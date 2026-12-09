import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { lintProject } from '../../src/index.js'
import { COMMAND_SIGNATURES } from '../../src/data/command-signatures/index.js'
import { writeSyntheticProject } from '../fixtures/synthetic-project.js'

const ENUM_RULE = 'commands/param-enum-range'
const PROCESS_JSON_MANUAL =
  'E:\\.REFERENCE\\EasyRPG-Player\\src\\game_interpreter.cpp:6153-6380'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-easyrpg-signatures-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[], string = ''): EventCommand {
  return { code, indent: 0, string, parameters }
}

function lintMap(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, engine, undefined, (map) => {
    const [page] = map.events[0]?.pages ?? []
    if (page !== undefined) page.eventCommands = eventCommands
  })
  return lintProject(directory, { encoding: 'cp932', runtime: runtime as never }).diagnostics
}

function enumFindings(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  return lintMap(engine, runtime, eventCommands).filter(
    (diagnostic) => diagnostic.ruleId === ENUM_RULE,
  )
}

describe('EasyRPG extension signatures', () => {
  it('registers all ten signatures through the shared map', () => {
    for (const code of [2002, 2003, 2050, 2051, 2052, 2053, 2055, 2056, 2057, 2058]) {
      assert.equal(COMMAND_SIGNATURES.get(code)?.code, code)
    }
  })

  // EasyRPG's operation switch has cases 0..8 and warns on anything else
  // (game_interpreter.cpp:6250-6367); target type accepts 0 switch, 1 variable,
  // 2 string (game_interpreter.cpp:6165-6196).
  it('accepts every ProcessJson operation and target type the interpreter handles', () => {
    for (const operation of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
      assert.deepEqual(
        enumFindings('2k3', 'easyrpg', [command(2055, [0, operation, 0, 5, 0, 1, 0, 1, 0, 3, 0])]),
        [],
      )
    }
    for (const targetType of [0, 1, 2]) {
      assert.deepEqual(
        enumFindings('2k3', 'easyrpg', [command(2055, [0, 8, 0, 5, 0, targetType, 0, 1, 0, 3, 0])]),
        [],
      )
    }
  })

  it('reports a ProcessJson operation beyond the interpreter switch', () => {
    const [diagnostic] = enumFindings('2k3', 'easyrpg', [
      command(2055, [0, 9, 0, 5, 0, 1, 0, 1, 0, 3, 0]),
    ])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      `map #1 event #1 page #1 command #0: command 2055 EasyRpg_ProcessJson parameter 1 (operation) is 9; the easyrpg interpreter only handles 0..8 and does nothing else`,
    )
  })

  it('reports a ProcessJson target type outside switch/variable/string', () => {
    const [diagnostic] = enumFindings('2k3', 'easyrpg', [
      command(2055, [0, 8, 0, 5, 0, 3, 0, 1, 0, 3, 0]),
    ])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      `map #1 event #1 page #1 command #0: command 2055 EasyRpg_ProcessJson parameter 5 (targetType) is 3; the easyrpg interpreter only handles 0, 1, 2 and does nothing else`,
    )
  })

  // pathMode uses StringEvalMode: 0 text, 1 direct string id, 2 indirect
  // (game_strings.h:62-66; game_interpreter.cpp:6206).
  it('reports a ProcessJson path mode outside text/direct/indirect', () => {
    const [diagnostic] = enumFindings('2k3', 'easyrpg', [
      command(2055, [0, 8, 0, 5, 0, 1, 0, 1, 3, 3, 0]),
    ])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      `map #1 event #1 page #1 command #0: command 2055 EasyRpg_ProcessJson parameter 8 (pathMode) is 3; the easyrpg interpreter only handles 0, 1, 2 and does nothing else`,
    )
  })

  // operation and targetType are ValueOrVariable results
  // (game_interpreter.cpp:6198, 6227): when the mode slot selects a variable,
  // the numeric slot holds a variable id and its value is not a constant the
  // domain can judge.
  it('does not judge ProcessJson enum slots that are variable references', () => {
    assert.deepEqual(
      enumFindings('2k3', 'easyrpg', [command(2055, [1, 9, 0, 5, 1, 9, 0, 1, 0, 3, 0])]),
      [],
    )
  })

  it('leaves the open-ended EasyRPG commands alone', () => {
    const commands: EventCommand[] = [
      command(2002, [0, 1, 0, 1, 1]),
      command(2003, [0, 1, 0, 1, 0, 1, 100, 100, 50, 50, 0, 0, 0]),
      command(2050, [0, 0, 0]),
      command(2051, [0, 1, 0, 10, 0, 1]),
      command(2052, [0, 0, 0, 0]),
      command(2053, [1, 1, 3]),
      command(2056, [0, 0, 0, 1, 0, 1, 0, 1, 0, 0]),
      command(2057, [0, 0]),
      command(2058, []),
    ]
    assert.deepEqual(enumFindings('2k3', 'easyrpg', commands), [])
  })
})
