import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { CommonEvent, Database, EventCommand, MapUnit } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-call-recursion-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

const RULE_ID = 'interpreter/call-recursion'

function command(code: number, parameters: number[] = []): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

function callCommonEvent(id: number): EventCommand {
  return command(12330, [0, id, 0])
}

function commonEvent(id: number, eventCommands: EventCommand[]): CommonEvent {
  return {
    ...(defaultRecord('CommonEvent', '2k3') as unknown as CommonEvent),
    id,
    name: `ce${id}`,
    trigger: 0,
    switchFlag: false,
    switchId: 1,
    eventCommands,
  }
}

function addCommonEvents(eventCommands: EventCommand[][]): (database: Database) => void {
  return (database) => {
    database.commonevents = eventCommands.map((commands, index) => commonEvent(index + 1, commands))
  }
}

function findings(directory: string, runtime?: 'rpg_rt_2k3' | 'easyrpg'): { severity: string; message: string }[] {
  return lintProject(directory, runtime === undefined ? { encoding: 'cp932' } : { encoding: 'cp932', runtime })
    .diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID)
    .map((diagnostic) => ({ severity: diagnostic.severity, message: diagnostic.message }))
}

describe(RULE_ID, () => {
  it('reports nothing when there is no call cycle', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', addCommonEvents([[callCommonEvent(2)], [command(12310)]]))
    assert.deepEqual(findings(directory), [])
  })

  it('reports a cycle between two common events once', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', addCommonEvents([[callCommonEvent(2)], [callCommonEvent(1)]]))
    const found = findings(directory)
    assert.equal(found.length, 1)
    assert.match(found[0]?.message ?? '', /common event #1 -> common event #2 -> common event #1/)
    assert.match(found[0]?.message ?? '', /no branch, loop or jump/)
    assert.equal(found[0]?.severity, 'warning')
  })

  it('reports the same unconditional cycle as an error for easyrpg', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', addCommonEvents([[callCommonEvent(1)]]))
    const found = findings(directory, 'easyrpg')
    assert.equal(found.length, 1)
    assert.equal(found[0]?.severity, 'error')
  })

  it('downgrades a cycle guarded by a conditional branch to a warning', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(
      directory,
      '2k3',
      addCommonEvents([
        [callCommonEvent(2)],
        [command(12010, [0, 1, 0, 0, 0, 0]), callCommonEvent(1), command(22011)],
      ]),
    )
    const found = findings(directory, 'easyrpg')
    assert.equal(found.length, 1)
    assert.equal(found[0]?.severity, 'warning')
    assert.match(found[0]?.message ?? '', /possible call cycle/)
  })

  it('resolves a CallEvent type 1 target within the same map', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map: MapUnit) => {
      const pages = map.events[0]?.pages ?? []
      pages.push({
        ...(defaultRecord('EventPage', '2k3') as unknown as MapUnit['events'][number]['pages'][number]),
        id: 2,
        eventCommands: [command(12330, [1, 1, 2])],
      })
    })
    const found = findings(directory)
    assert.equal(found.length, 1)
    assert.match(found[0]?.message ?? '', /map #1 event #1 page #2 -> map #1 event #1 page #2/)
  })

  it('ignores a CallEvent pointing at a missing common event', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', addCommonEvents([[callCommonEvent(9)]]))
    assert.deepEqual(findings(directory), [])
  })

  it('does not follow CallCommonEvent 1005, which only runs inside a battle', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.commonevents = [commonEvent(1, [command(1005, [1])])]
      const troop = defaultRecord('Troop', '2k3') as unknown as Database['troops'][number]
      const page = defaultRecord('TroopPage', '2k3') as unknown as Database['troops'][number]['pages'][number]
      database.troops = [
        {
          ...troop,
          id: 1,
          name: 'slimes',
          members: [],
          pages: [{ ...page, id: 1, eventCommands: [command(1005, [1])] }],
        },
      ]
    })
    assert.deepEqual(findings(directory), [])
  })
})


