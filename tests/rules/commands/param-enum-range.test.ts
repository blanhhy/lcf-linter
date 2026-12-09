import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'commands/param-enum-range'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-enum-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[]): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

function lintCommand(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, engine, undefined, (map) => {
    const [page] = map.events[0]?.pages ?? []
    if (page === undefined) return
    page.eventCommands = eventCommands
  })
  return lintProject(directory, { encoding: 'cp932', runtime: runtime as never }).diagnostics
}

function enumFindings(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  return lintCommand(engine, runtime, eventCommands).filter((diagnostic) => diagnostic.ruleId === RULE_ID)
}

describe(RULE_ID, () => {
  // testbed/out/manual2003/changegold.htm:9-19: operation is Increase/Decrease,
  // operand is Constant/Variable.
  it('accepts the two operations ChangeGold offers', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10310, [0, 0, 100])]), [])
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10310, [1, 1, 7])]), [])
  })

  it('reports an operation the interpreter does not handle, naming the manual', () => {
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(10310, [2, 0, 100])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 10310 ChangeGold parameter 0 (operation) is 2; the rpg_rt_2k3 interpreter only handles 0, 1 and does nothing else',
    )
  })

  // testbed/out/manual2003/callevent.htm:10-23: Common Event / Map event constant /
  // Map event variable; Maniacs adds the two variable forms (game_interpreter.cpp:4085-4094).
  it('accepts the three call types 2k3 offers and reports a fourth', () => {
    for (const callType of [0, 1, 2]) {
      assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(12330, [callType, 1, 1])]), [])
    }
    assert.equal(enumFindings('2k3', 'rpg_rt_2k3', [command(12330, [3, 1, 1])]).length, 1)
  })

  it('lets Maniacs use the variable common event call', () => {
    assert.deepEqual(enumFindings('2k3', 'maniacs', [command(12330, [3, 1, 1])]), [])
    assert.deepEqual(enumFindings('2k3', 'maniacs', [command(12330, [4, 1, 1])]), [])
  })

  it('checks the page slot only for the call types that use it', () => {
    // R48 marks parameter 1 of call_event_parameters as `unk` (CommandsGI_0.scm:668,674).
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(12330, [0, 1, 1565166171])]), [])
    assert.deepEqual(
      lintCommand('2k3', 'rpg_rt_2k3', [command(12330, [0, 1, 1565166171])]).filter(
        (diagnostic) => diagnostic.ruleId === 'commands/param-int-range',
      ),
      [],
    )
    // Map event variable call: page is a variable id, so the garbage value is real.
    assert.equal(
      lintCommand('2k3', 'rpg_rt_2k3', [command(12330, [2, 1, 1565166171])]).filter(
        (diagnostic) => diagnostic.ruleId === 'commands/param-int-range',
      ).length,
      1,
    )
  })
})
