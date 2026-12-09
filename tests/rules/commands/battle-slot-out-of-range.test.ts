import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand, Troop } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'commands/battle-slot-out-of-range'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-battle-slot-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[]): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

function troopWith(engine: '2k' | '2k3', id: number, memberCount: number, commands: EventCommand[]): Troop {
  const members = Array.from({ length: memberCount }, (_, index) => ({
    ...defaultRecord('TroopMember', engine),
    id: index + 1,
    enemyId: 1,
  }))
  const page = { ...defaultRecord('TroopPage', engine), id: 1, eventCommands: commands }
  return {
    ...defaultRecord('Troop', engine),
    id,
    name: 'Ambush',
    members,
    pages: [page],
  } as unknown as Troop
}

function ruleDiagnostics(directory: string) {
  return lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID)
}

const OUT_OF_RANGE: { code: number; parameters: number[] }[] = [
  { code: 13110, parameters: [2, 0, 0, 0, 0] },
  { code: 13120, parameters: [2, 0, 0, 0] },
  { code: 13130, parameters: [2, 0, 0] },
  { code: 13150, parameters: [2] },
  { code: 13260, parameters: [1, 2, 0, 0] },
  { code: 13310, parameters: [3, 2, 0, 0, 0] },
  { code: 1006, parameters: [2, 2, 0] },
]

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports nothing when the slot is in range', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      database.troops = [troopWith('2k', 1, 2, [command(13110, [1, 0, 0, 0, 0])])]
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports every slot-addressing command when the literal slot is past the last member', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.troops = [troopWith('2k3', 1, 2, OUT_OF_RANGE.map(({ code, parameters }) => command(code, parameters)))]
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, OUT_OF_RANGE.length)
    for (const [index, diagnostic] of diagnostics.entries()) {
      assert.equal(diagnostic.severity, 'warning')
      assert.deepEqual(diagnostic.location, { file: 'RPG_RT.ldb' })
      assert.match(diagnostic.message, new RegExp(`command ${OUT_OF_RANGE[index]?.code} `))
      assert.match(diagnostic.message, /targets enemy slot #2, but the troop has only 2 members/)
    }
  })

  it('reports the troop, page, and command index in the message', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.troops = [
        troopWith('2k3', 2, 3, [
          command(10110, []),
          command(10110, []),
          command(10110, []),
          command(10110, []),
          command(13110, [5, 0, 0, 0, 0]),
        ]),
      ]
    })
    const [diagnostic] = ruleDiagnostics(directory)
    assert.equal(
      diagnostic?.message,
      'Troop #2 page #1 command #4: command 13110 ChangeMonsterHP targets enemy slot #5, but the troop has only 3 members; the command addresses an enemy that does not exist',
    )
  })

  it('does not report 13260 with -1 (all targets)', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.troops = [troopWith('2k3', 1, 2, [command(13260, [1, -1, 0, 0])])]
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('does not report 13260 when the allies flag selects an actor battler', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.troops = [troopWith('2k3', 1, 2, [command(13260, [1, 7, 0, 1])])]
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('does not report slot commands in a common event (the troop is unknown)', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.commonevents = [
        {
          id: 1,
          name: 'shared',
          trigger: 0,
          switchFlag: false,
          switchId: 1,
          eventCommands: OUT_OF_RANGE.map(({ code, parameters }) => command(code, parameters)),
        },
      ]
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('only checks 13310 when the branch is an enemy condition', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.troops = [troopWith('2k3', 1, 2, [command(13310, [0, 2, 0, 0, 0])])]
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('only checks 1006 in slot mode', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.troops = [
        troopWith('2k3', 1, 2, [command(1006, [0, 2, 0]), command(1006, [1, 2, 0])]),
      ]
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })
})
