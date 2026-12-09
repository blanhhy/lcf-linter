import type { EventCommand } from 'rpgrt'
import { BLOCK_ROLES, type BlockFamily } from '../../data/blocks.js'

export interface UnpairedIssue {
  index: number
  message: string
}

export interface IndentIssue {
  index: number
  expected: number
  actual: number
}

export interface BlockBody {
  openerIndex: number
  start: number
  end: number
  family: BlockFamily
}

export interface BlockScan {
  unpaired: UnpairedIssue[]
  indent: IndentIssue[]
  bodies: BlockBody[]
  blocks: ScannedBlock[]
}

// A block as the scanner paired it, independent of the indents written.
export interface ScannedBlock {
  openerIndex: number
  family: BlockFamily
  separators: number[]
  closerIndex: number | undefined
  active: boolean
}

interface OpenBlock {
  family: BlockFamily
  code: number
  index: number
  active: boolean
  bodyStart: number | undefined
  record: ScannedBlock
}

function activeCount(blocks: readonly OpenBlock[]): number {
  return blocks.filter((block) => block.active).length
}

export function scanBlocks(commands: readonly EventCommand[]): BlockScan {
  const unpaired: UnpairedIssue[] = []
  const indent: IndentIssue[] = []
  const bodies: BlockBody[] = []
  const blocks: ScannedBlock[] = []
  const stack: OpenBlock[] = []

  const closeBody = (block: OpenBlock, end: number): void => {
    if (block.bodyStart === undefined) return
    bodies.push({ openerIndex: block.index, start: block.bodyStart, end, family: block.family })
    block.bodyStart = undefined
  }

  const checkIndent = (index: number, expected: number, actual: number): void => {
    if (actual !== expected) indent.push({ index, expected, actual })
  }

  commands.forEach((command, index) => {
    const role = BLOCK_ROLES.get(command.code)
    if (role === undefined) {
      checkIndent(index, activeCount(stack), command.indent)
      return
    }
    const { family, kind } = role

    if (kind === 'opener') {
      checkIndent(index, activeCount(stack), command.indent)
      const record: ScannedBlock = {
        openerIndex: index,
        family,
        separators: [],
        closerIndex: undefined,
        active: !family.lenient,
      }
      blocks.push(record)
      stack.push({
        family,
        code: command.code,
        index,
        active: !family.lenient,
        bodyStart: family.bodyFromOpener ? index + 1 : undefined,
        record,
      })
      return
    }

    for (;;) {
      const top = stack[stack.length - 1]
      if (top === undefined || top.active || top.family === family) break
      stack.pop()
    }

    const top = stack[stack.length - 1]
    if (top === undefined || top.family !== family) {
      const suffix = top === undefined ? '' : `; innermost open block is ${top.code} (${top.family.name})`
      unpaired.push({
        index,
        message: `${kind} ${command.code} (${family.name} block) has no matching opener${suffix}`,
      })
      return
    }

    checkIndent(index, activeCount(stack.slice(0, -1)), command.indent)
    closeBody(top, index)
    top.bodyStart = index + 1
    if (kind === 'separator') {
      top.active = true
      top.record.active = true
      top.record.separators.push(index)
    } else {
      top.record.closerIndex = index
      stack.pop()
    }
  })

  for (const block of stack) {
    if (!block.active) continue
    unpaired.push({
      index: block.index,
      message: `opener ${block.code} (${block.family.name} block) is never closed; expects closer ${block.family.closer}`,
    })
  }

  return { unpaired, indent, bodies, blocks: blocks.filter((block) => block.active) }
}
