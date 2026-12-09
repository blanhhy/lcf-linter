import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { Database, EventCommand } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const ENUM_RULE = 'commands/param-enum-range'
const created: string[] = []

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[]): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

function lintTroop(commands: EventCommand[]) {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-troop-'))
  created.push(directory)
  writeSyntheticProject(directory, '2k3', (database) => {
    type TroopPage = Database['troops'][number]['pages'][number]
    const page = {
      ...(defaultRecord('TroopPage', '2k3') as object),
      // The encoder addresses array elements by an id even when the record has no
      // such field in the schema.
      id: 1,
      eventCommands: commands,
    } as unknown as TroopPage
    database.troops = [
      {
        ...(defaultRecord('Troop', '2k3') as unknown as Database['troops'][number]),
        id: 1,
        pages: [page],
      },
    ]
  })
  return lintProject(directory, { encoding: 'cp932', runtime: 'rpg_rt_2k3' }).diagnostics
}

describe('battle event commands', () => {
  it('checks the enum slots of a troop page command', () => {
    const findings = lintTroop([command(13110, [0, 5, 0, 1, 1])]).filter(
      (diagnostic) => diagnostic.ruleId === ENUM_RULE,
    )
    assert.equal(findings.length, 1)
    assert.match(findings[0]!.message, /^troop #1 page #1 command #0: command 13110 ChangeMonsterHP parameter 1 \(remove\) is 5;/)
  })

  it('accepts the values the battle editor offers', () => {
    const findings = lintTroop([command(13110, [0, 1, 2, 100, 1])]).filter(
      (diagnostic) => diagnostic.ruleId === ENUM_RULE,
    )
    assert.deepEqual(findings, [])
  })

  it('still reads a map-only command inside a troop page as a battle command', () => {
    // 10710 is Enemy Encounter outside battle; troop pages use 13150 instead, so
    // the map rules must not claim the target troop is missing.
    const findings = lintTroop([command(10710, [99, 0, 0, 0])]).filter(
      (diagnostic) => diagnostic.ruleId === 'commands/enemy-encounter-target-missing',
    )
    assert.deepEqual(findings, [])
  })
})
