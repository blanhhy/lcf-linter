import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-blocks-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

const RULE_ID = 'blocks/unpaired-closer'

function command(code: number, indent = 0, parameters: number[] = []): EventCommand {
  return { code, indent, string: '', parameters }
}

function unpairedFor(diagnostics: ReturnType<typeof lintProject>['diagnostics']) {
  return diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID)
}

describe(RULE_ID, () => {
  it('reports nothing for properly paired blocks in a map page and a common event', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(
      directory,
      '2k3',
      (database) => {
        database.commonevents = [
          {
            id: 1,
            name: 'shared',
            trigger: 0,
            switchFlag: false,
            switchId: 1,
            eventCommands: [command(12210), command(22210)],
          },
        ]
      },
      (map) => {
        const [page] = map.events[0]?.pages ?? []
        if (page === undefined) return
        page.eventCommands = [
          command(10140, 0, [2]),
          command(20140, 0, [0]),
          command(10110, 1),
          command(20140, 0, [1]),
          command(10110, 1),
          command(20141),
          command(12010),
          command(22010),
          command(22011),
        ]
      },
    )
    assert.deepEqual(unpairedFor(lintProject(directory, { encoding: 'cp932' }).diagnostics), [])
  })

  it('flags a closer with no opener as an error', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [command(22011), command(10110)]
    })
    const [diagnostic, ...rest] = unpairedFor(lintProject(directory, { encoding: 'cp932' }).diagnostics)
    assert.equal(rest.length, 0)
    assert.equal(diagnostic?.severity, 'error')
    assert.deepEqual(diagnostic?.location, { file: 'Map0001.lmu', mapId: 1, eventId: 1, pageId: 1, commandIndex: 0 })
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: closer 22011 (conditional block) has no matching opener',
    )
  })

  it('flags a separator with no opener as an error', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [command(10110), command(20140, 0, [0]), command(10110, 1), command(20141)]
    })
    const diagnostics = unpairedFor(lintProject(directory, { encoding: 'cp932' }).diagnostics)
    assert.equal(diagnostics.length, 2)
    assert.equal(diagnostics[0]?.location?.commandIndex, 1)
    assert.equal(diagnostics[0]?.severity, 'error')
    assert.equal(diagnostics[1]?.location?.commandIndex, 3)
  })

  it('flags an opener that is never closed', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [command(10140, 0, [2]), command(20140, 0, [0]), command(10110, 1)]
    })
    const diagnostics = unpairedFor(lintProject(directory, { encoding: 'cp932' }).diagnostics)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'error')
    assert.equal(diagnostics[0]?.location?.commandIndex, 0)
    assert.equal(
      diagnostics[0]?.message,
      'map #1 event #1 page #1 command #0: opener 10140 (choice block) is never closed; expects closer 20141',
    )
  })

  it('reports a closer that does not match the innermost open block', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [command(12010), command(20141), command(22011)]
    })
    const diagnostics = unpairedFor(lintProject(directory, { encoding: 'cp932' }).diagnostics)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 1)
    assert.equal(
      diagnostics[0]?.message,
      'map #1 event #1 page #1 command #1: closer 20141 (choice block) has no matching opener; innermost open block is 12010 (conditional)',
    )
  })

  it('does not flag an unclosed shop, inn, or battle-result opener without a branch', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [command(10720), command(10110, 0), command(10730), command(10710), command(10110, 0)]
    })
    assert.deepEqual(unpairedFor(lintProject(directory, { encoding: 'cp932' }).diagnostics), [])
  })

  it('pairs a shop block that has its branch and closer', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [command(10720), command(20720), command(10110, 1), command(20722)]
    })
    assert.deepEqual(unpairedFor(lintProject(directory, { encoding: 'cp932' }).diagnostics), [])
  })

  it('flags a closer with no opener inside a common event', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.commonevents = [
        { id: 1, name: 'shared', trigger: 3, switchFlag: false, switchId: 1, eventCommands: [command(22210)] },
      ]
    })
    const diagnostics = unpairedFor(lintProject(directory, { encoding: 'cp932' }).diagnostics)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'error')
    assert.deepEqual(diagnostics[0]?.location, { file: 'RPG_RT.ldb', commonEventId: 1, commandIndex: 0 })
  })
})
