import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { lintProject } from '../../src/index.js'
import { writeSyntheticProject } from '../fixtures/synthetic-project.js'

const RULE_ID = 'commands/param-enum-range'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-control-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[], string = ''): EventCommand {
  return { code, indent: 0, string, parameters }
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

describe('control flow command signatures', () => {
  // conditionalbranch.htm:96-160 lists the ten conditions of the editor, and
  // 2k3 v1.11 adds Timer 2 and Other; EasyRPG gates 10/11 on IsRPG2k3Commands
  // and 12-16 on IsPatchManiac (game_interpreter.cpp:3770-3990).
  it('accepts the conditions each runtime implements and reports one it does not', () => {
    const conditions = (type: number) => command(12010, [type, 1, 0, 0, 0, 0])
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [conditions(10)]), [])
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [conditions(11)]), [])
    assert.deepEqual(enumFindings('2k', 'rpg_rt_2k', [conditions(9)]), [])
    const [timer2] = enumFindings('2k', 'rpg_rt_2k', [conditions(10)])
    assert.match(timer2?.message ?? '', /command 12010 ConditionalBranch parameter 0 \(conditionType\) is 10;/)
    assert.deepEqual(enumFindings('2k3', 'easyrpg', [conditions(11)]), [])
    const [maniac] = enumFindings('2k3', 'easyrpg', [conditions(12)])
    assert.match(maniac?.message ?? '', /parameter 0 \(conditionType\) is 12;/)
    assert.deepEqual(enumFindings('2k3', 'maniacs', [conditions(16)]), [])
  })

  // The else flag is what the editor writes; the interpreter skips to 22010 on
  // its own (game_interpreter.cpp:3800-3812), so a stale flag is a structural
  // problem, not an interpreter one.
  it('does not complain about the else flag or about the bare block commands', () => {
    const block = [
      command(12010, [0, 1, 0, 0, 0, 1]),
      command(22010, []),
      command(10110, [], 'text'),
      command(20110, [], 'more'),
      command(22011, []),
    ]
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', block), [])
  })

  it('reads no parameters for the closing commands', () => {
    const closers = [command(12110, [3]), command(12220, []), command(12420, []), command(12510, [])]
    for (const code of closers) {
      const findings = lintCommand('2k3', 'rpg_rt_2k3', [code]).filter(
        (diagnostic) => diagnostic.ruleId.startsWith('commands/param-'),
      )
      assert.deepEqual(findings, [])
    }
  })
})
