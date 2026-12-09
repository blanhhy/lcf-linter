import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'commands/battle-command-in-map-event'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-battle-map-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[] = []): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

function ruleDiagnostics(directory: string) {
  return lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID)
}

const BATTLE_CODES = [1005, 1006, 1007, 13110, 13120, 13130, 13150, 13260, 13310] as const

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports a hint for a battle-only command in a map event page', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      const page = map.events[0]?.pages[0]
      if (page === undefined) return
      page.eventCommands = [command(13110, [0, 0, 0, 0, 0])]
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.severity, 'hint')
    assert.deepEqual(diagnostic?.location, {
      file: 'Map0001.lmu',
      mapId: 1,
      eventId: 1,
      pageId: 1,
      commandIndex: 0,
    })
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 13110 ChangeMonsterHP is a battle event command; outside a battle event the runtime has no handler for it and skips it',
    )
  })

  it('reports every battle-only code used in a map event page', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const page = map.events[0]?.pages[0]
      if (page === undefined) return
      page.eventCommands = BATTLE_CODES.map((code) => command(code))
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, BATTLE_CODES.length)
    for (const [index, diagnostic] of diagnostics.entries()) {
      assert.match(diagnostic.message, new RegExp(`: command ${BATTLE_CODES[index]} `))
      assert.match(diagnostic.message, /outside a battle event the runtime has no handler for it/)
    }
  })

  it('reports a battle-state command in a common event', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.commonevents = [
        {
          id: 1,
          name: 'shared',
          trigger: 0,
          switchFlag: false,
          switchId: 1,
          eventCommands: [command(1005, [1]), command(1007, [0, 0, 0]), command(13110, [0, 0, 0, 0, 0])],
        },
      ]
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.deepEqual(diagnostic?.location, { file: 'RPG_RT.ldb', commonEventId: 1, commandIndex: 2 })
    assert.equal(
      diagnostic?.message,
      'common event #1 command #2: command 13110 ChangeMonsterHP is a battle event command; outside a battle event the runtime has no handler for it and skips it',
    )
  })

  it('does not report 1005 or 1007 in a common event (valid when called from a battle)', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.commonevents = [
        {
          id: 1,
          name: 'shared',
          trigger: 0,
          switchFlag: false,
          switchId: 1,
          eventCommands: [command(1005, [1]), command(1007, [0, 0, 0])],
        },
      ]
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('does not report ordinary commands in a map event page', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      const page = map.events[0]?.pages[0]
      if (page === undefined) return
      page.eventCommands = [command(10110), command(10210, [0, 0, 1, 1])]
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })
})
