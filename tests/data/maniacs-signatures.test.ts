import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { lintProject } from '../../src/index.js'
import { writeSyntheticProject } from '../fixtures/synthetic-project.js'

const ENUM_RULE = 'commands/param-enum-range'
const EDITOR_RANGE_RULE = 'commands/param-editor-range'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-maniacs-signatures-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[], string = ''): EventCommand {
  return { code, indent: 0, string, parameters }
}

/**
 * Maniacs commands live in map/common events; this walks a map event so the
 * command rules see them. The 2000/2003 walker (src/rules/commands/walk.ts:47-69)
 * is enough because the rules key off the runtime, not the event kind.
 */
function lintMap(eventCommands: EventCommand[]) {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, '2k3', undefined, (map) => {
    const [page] = map.events[0]?.pages ?? []
    if (page !== undefined) page.eventCommands = eventCommands
  })
  return lintProject(directory, { encoding: 'cp932', runtime: 'maniacs' }).diagnostics
}

function enumFindings(eventCommands: EventCommand[]) {
  return lintMap(eventCommands).filter((diagnostic) => diagnostic.ruleId === ENUM_RULE)
}

function rangeFindings(eventCommands: EventCommand[]) {
  return lintMap(eventCommands).filter((diagnostic) => diagnostic.ruleId === EDITOR_RANGE_RULE)
}

describe('Maniacs command signatures', () => {
  // testbed/refs/maniacs/Common/command_list.txt:110 and update.txt:172-176: the
  // 241028 operation list runs from copy (0) through copy-from (22).
  it('accepts every ControlVarArray operation the 241028 reference lists', () => {
    for (const operation of [0, 4, 16, 22]) {
      assert.deepEqual(enumFindings([command(3013, [operation, 0, 1, 2, 3])]), [])
    }
  })

  // SetGameOption gained the window face size option (7) in 241028
  // (update.txt:181-182); the handler switch reads 0-7
  // (game_interpreter.cpp:5335-5427).
  it('accepts the SetGameOption window-face-size option', () => {
    assert.deepEqual(enumFindings([command(3018, [0, 7, 32, 0])]), [])
  })

  it('reports a SetGameOption option the Maniacs handler does not know', () => {
    const [diagnostic] = enumFindings([command(3018, [0, 8, 0, 0])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 3018 SetGameOption parameter 1 (optionType) is 8; the maniacs interpreter only handles 0, 1, 2, 3, 4, 5, 6, 7 and does nothing else',
    )
  })

  // An entire-party GetBattleInfo has no target id: the handler only reads
  // targetType, infoType and the output start (game_interpreter_battle.cpp:941-977).
  it('does not judge the target id of an entire-party GetBattleInfo', () => {
    assert.deepEqual(enumFindings([command(3012, [4, 0, 5, 0, 1])]), [])
    assert.deepEqual(enumFindings([command(3012, [2, 0, 9, 0, 1])]), [])
  })

  it('judges the target mode of a single-target GetBattleInfo', () => {
    const [diagnostic] = enumFindings([command(3012, [0, 0, 5, 1, 1])])
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 3012 GetBattleInfo parameter 2 (targetMode) is 5; the maniacs interpreter only handles 0, 1, 2 and does nothing else',
    )
  })

  // Font size is writeable only when mode nibble 5 is clear; otherwise the slot
  // is a variable id (game_interpreter.cpp:4738). The editor range is 1..255.
  it('checks the ShowStringPicture font size in constant mode', () => {
    const parameters = new Array<number>(22).fill(0)
    parameters[20] = 300
    const [diagnostic] = rangeFindings([command(3007, parameters)])
    assert.equal(diagnostic?.severity, 'hint')
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 3007 ShowStringPicture parameter 20 (fontSize) is 300, outside the editor range 1..255',
    )
  })

  it('treats the ShowStringPicture font size as a variable id in variable mode', () => {
    const parameters = new Array<number>(22).fill(0)
    parameters[0] = 0x100000 // nibble 5 = 1
    parameters[20] = 300
    assert.deepEqual(rangeFindings([command(3007, parameters)]), [])
  })
})
