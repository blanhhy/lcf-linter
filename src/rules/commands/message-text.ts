import type { EventCommand } from 'rpgrt'
import { BLOCK_ROLES } from '../../data/blocks.js'
import type { Location } from '../../diagnostics/diagnostic.js'
import type { Project } from '../../model/project.js'
import { forEachCommandList } from './walk.js'

const SHOW_MESSAGE = 10110
const SHOW_MESSAGE_CONTINUATION = 20110
const CHANGE_FACE_GRAPHIC = 10130

/** One physical display line inside a ShowMessage block. */
export interface MessageLine {
  readonly text: string
  readonly commandIndex: number
}

export interface MessageBlock {
  readonly startIndex: number
  readonly lines: readonly MessageLine[]
  /** True when a face graphic window is certainly on for this message. */
  readonly face: boolean
  readonly locate: (commandIndex: number) => Location
}

function pushLines(target: MessageLine[], commandIndex: number, text: string): void {
  // rpgrt decodes the 0x0A line separator inside a command string as "\n".
  for (const line of text.split('\n')) target.push({ text: line, commandIndex })
}

/**
 * Visits every ShowMessage block in order. A block is one 10110 followed by its
 * 20110 continuations.
 *
 * Whether a face window is on is looked up by walking backwards from the block,
 * the way the tkool editor finds the face it previews
 * (E:\tkool-event-editor\src\lib\eventCommands.ts:577-601 findFaceGraphicBefore):
 * the nearest ChangeFaceGraphic decides, an empty face name clears it, and a
 * change inside a branch that excludes this block is skipped by jumping above
 * the block opener (skipMutualBranch, :551-570). A list may inherit a face from
 * its caller, so a list with no face command of its own counts as "off" and
 * takes the 50-unit limit.
 */
export function forEachMessageBlock(project: Project, visit: (block: MessageBlock) => void): void {
  forEachCommandList(project, (list) => {
    const faceBefore = new Map<number, boolean>()
    let index = 0
    while (index < list.commands.length) {
      const command = list.commands[index]
      if (command === undefined) break

      if (command.code !== SHOW_MESSAGE) {
        index++
        continue
      }

      const startIndex = index
      const lines: MessageLine[] = []
      pushLines(lines, index, command.string)
      index++
      while (index < list.commands.length && list.commands[index]?.code === SHOW_MESSAGE_CONTINUATION) {
        pushLines(lines, index, list.commands[index]?.string ?? '')
        index++
      }

      let face = faceBefore.get(startIndex)
      if (face === undefined) {
        face = findFaceBefore(list.commands, startIndex)
        faceBefore.set(startIndex, face)
      }
      visit({ startIndex, lines, face, locate: list.locate })
    }
  })
}

/** Index of the closer that belongs to the block opened at openerIndex, or -1. */
function findBlockCloser(commands: readonly EventCommand[], openerIndex: number): number {
  const indent = commands[openerIndex]?.indent
  for (let index = openerIndex + 1; index < commands.length; index++) {
    const role = BLOCK_ROLES.get(commands[index]?.code ?? 0)
    if (role?.kind !== 'closer' || commands[index]?.indent !== indent) continue
    return index
  }
  return -1
}

/**
 * A branch separator only tells which branch runs. When the target lies inside
 * the same block, the branch above the separator does not run before it, so the
 * scan jumps above the opener; when the target lies after the whole block, the
 * branch did run and the scan continues normally.
 */
function skipMutualBranch(commands: readonly EventCommand[], index: number, before: number): number {
  const separator = BLOCK_ROLES.get(commands[index]?.code ?? 0)
  if (separator?.kind !== 'separator') return index
  const indent = commands[index]?.indent
  for (let openerIndex = index - 1; openerIndex >= 0; openerIndex--) {
    const candidate = commands[openerIndex]
    if (candidate?.indent !== indent) continue
    const role = BLOCK_ROLES.get(candidate.code)
    if (role?.kind !== 'opener' || role.family !== separator.family) continue
    const closer = findBlockCloser(commands, openerIndex)
    if (closer < 0 || before > closer) return index
    return openerIndex - 1
  }
  return index
}

/** Face-window state on entry to the command at `before`. */
function findFaceBefore(commands: readonly EventCommand[], before: number): boolean {
  let index = before - 1
  while (index >= 0) {
    const skipped = skipMutualBranch(commands, index, before)
    if (skipped !== index) {
      index = skipped
      continue
    }
    const command = commands[index]
    if (command?.code === CHANGE_FACE_GRAPHIC) return command.string.length > 0
    index--
  }
  return false
}

/**
 * Width of a display line in half-width units. `\n[n]` (actor name) and
 * `\v[n]` (variable value) render text whose width is only known at run time;
 * they contribute nothing to `units` and set `unknown`, so a line can still be
 * reported when the measurable part already exceeds the limit.
 */
export interface LineMeasurement {
  readonly units: number
  readonly unknown: boolean
}

export function measureLine(text: string): LineMeasurement {
  let units = 0
  let unknown = false
  let index = 0
  while (index < text.length) {
    const codePoint = text.codePointAt(index)
    if (codePoint === undefined) break
    const char = String.fromCodePoint(codePoint)

    if (char === '\\') {
      const command = text[index + 1]
      if (command === undefined) {
        // A trailing lone backslash has no documented rendering; count it.
        units += 1
        index++
        continue
      }
      if (command === '\\') {
        // The manual says \\ is displayed as a single backslash, so it takes one cell.
        units += 1
        index += 2
        continue
      }
      if (command === 'n' || command === 'v') unknown = true
      // Every control code consumes its syntax without a known width.
      index += 2
      if (text[index] === '[') {
        const close = closingBracket(text, index)
        if (close !== -1) index = close + 1
      }
      continue
    }

    units += isFullWidth(codePoint) ? 2 : 1
    index += char.length
  }
  return { units, unknown }
}

/**
 * Width of the text as it was typed into the editor's input box, in half-width
 * units, with no control-code handling: `\c[3]` is five typed characters and a
 * full-width glyph takes two. This is the measure the tkool editor's 64-unit
 * input limit applies to (docs/AGENTS/PLAN.md:73).
 */
export function typedWidth(text: string): number {
  let units = 0
  for (const char of text) units += isFullWidth(char.codePointAt(0) ?? 0) ? 2 : 1
  return units
}

function closingBracket(text: string, openIndex: number): number {
  let depth = 0
  for (let index = openIndex; index < text.length; index++) {
    if (text[index] === '[') depth++
    else if (text[index] === ']') {
      depth--
      if (depth === 0) return index
    }
  }
  return -1
}

/**
 * RM2k/2k3 draw with a 6px half-width cell: a half-width glyph is 1 unit and a
 * full-width glyph is 2 (EasyRPG window_message.cpp:733-738 get_width).
 */
function isFullWidth(codePoint: number): boolean {
  return (
    (codePoint >= 0x1100 && codePoint <= 0x115f) || // Hangul Jamo
    (codePoint >= 0x2e80 && codePoint <= 0x303e) || // CJK radicals, symbols, punctuation
    (codePoint >= 0x3041 && codePoint <= 0x33ff) || // kana, CJK compatibility
    (codePoint >= 0x3400 && codePoint <= 0x4dbf) ||
    (codePoint >= 0x4e00 && codePoint <= 0x9fff) ||
    (codePoint >= 0xa000 && codePoint <= 0xa4cf) ||
    (codePoint >= 0xa960 && codePoint <= 0xa97f) ||
    (codePoint >= 0xac00 && codePoint <= 0xd7a3) || // Hangul syllables
    (codePoint >= 0xf900 && codePoint <= 0xfaff) ||
    (codePoint >= 0xfe10 && codePoint <= 0xfe19) ||
    (codePoint >= 0xfe30 && codePoint <= 0xfe6f) ||
    (codePoint >= 0xff00 && codePoint <= 0xff60) || // fullwidth forms (FF61+ are half-width)
    (codePoint >= 0xffe0 && codePoint <= 0xffe6) ||
    (codePoint >= 0x1b000 && codePoint <= 0x1b001) ||
    (codePoint >= 0x1f200 && codePoint <= 0x1f251) ||
    (codePoint >= 0x20000 && codePoint <= 0x3fffd)
  )
}
