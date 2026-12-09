import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, unlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { CommonEvent, EventCommand, MapUnit, Troop } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'commands/common-event-target-missing'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-common-event-target-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[]): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

function commonEvent(id: number, eventCommands: EventCommand[]): CommonEvent {
  return { id, name: `ce-${id}`, trigger: 0, switchFlag: false, switchId: 1, eventCommands }
}

function troopWith(engine: '2k' | '2k3', id: number, commands: EventCommand[]): Troop {
  const page = { ...defaultRecord('TroopPage', engine), id: 1, eventCommands: commands }
  return {
    ...defaultRecord('Troop', engine),
    id,
    name: 'Ambush',
    members: [],
    pages: [page],
  } as unknown as Troop
}

function setCommands(map: MapUnit, commands: EventCommand[]): void {
  const page = map.events[0]?.pages[0]
  if (page !== undefined) page.eventCommands = commands
}

function ruleDiagnostics(directory: string) {
  return lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID)
}

const MISSING_ID = 42

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k3 project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3')
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports nothing when the common event exists for CallEvent and CallCommonEvent', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(
      directory,
      '2k3',
      (database) => {
        database.commonevents = [commonEvent(7, [])]
        database.troops = [troopWith('2k3', 2, [command(1005, [7])])]
      },
      (map) => setCommands(map, [command(12330, [0, 7, 0])]),
    )
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports a missing CallEvent common event in a map event', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [command(10110, []), command(12330, [0, MISSING_ID, 0])])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.severity, 'warning')
    assert.deepEqual(diagnostic?.location, {
      file: 'Map0001.lmu',
      mapId: 1,
      eventId: 1,
      pageId: 1,
      commandIndex: 1,
    })
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #1: command 12330 CallEvent targets common event #42, which does not exist; the runtime skips the call',
    )
  })

  it('reports a missing CallEvent common event inside a common event', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.commonevents = [commonEvent(3, [command(12330, [0, MISSING_ID, 0])])]
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.deepEqual(diagnostic?.location, { file: 'RPG_RT.ldb', commonEventId: 3, commandIndex: 0 })
    assert.equal(
      diagnostic?.message,
      'common event #3 command #0: command 12330 CallEvent targets common event #42, which does not exist; the runtime skips the call',
    )
  })

  it('reports a missing CallCommonEvent common event in a 2k3 troop page', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.troops = [troopWith('2k3', 2, [command(10110, []), command(1005, [MISSING_ID])])]
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.severity, 'warning')
    assert.deepEqual(diagnostic?.location, { file: 'RPG_RT.ldb' })
    assert.equal(
      diagnostic?.message,
      'Troop #2 page #1 command #1: command 1005 CallCommonEvent targets common event #42, which does not exist; the battle event is interrupted',
    )
  })

  it('checks CallCommonEvent in 2k troop pages as well', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      database.troops = [troopWith('2k', 2, [command(1005, [MISSING_ID])])]
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /command 1005 CallCommonEvent targets common event #42/)
  })

  it('only checks CallEvent type 0 (common event)', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [
        command(12330, [1, MISSING_ID, 1]),
        command(12330, [2, MISSING_ID, MISSING_ID]),
      ])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports nothing when the database is missing', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3')
    unlinkSync(join(directory, 'RPG_RT.ldb'))
    assert.deepEqual(ruleDiagnostics(directory), [])
  })
})
