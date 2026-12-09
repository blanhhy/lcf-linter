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
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-indent-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

const RULE_ID = 'blocks/indent-mismatch'

function command(code: number, indent = 0, parameters: number[] = []): EventCommand {
  return { code, indent, string: '', parameters }
}

function indentFor(diagnostics: ReturnType<typeof lintProject>['diagnostics']) {
  return diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID)
}

describe(RULE_ID, () => {
  it('reports nothing when indent matches block depth, including a shop with and without branch', () => {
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
            eventCommands: [command(12210), command(10110, 1), command(22210)],
          },
        ]
      },
      (map) => {
        const [page] = map.events[0]?.pages ?? []
        if (page === undefined) return
        page.eventCommands = [
          command(12010, 0),
          command(10110, 1),
          command(22010, 0),
          command(10110, 1),
          command(22011, 0),
          command(10720, 0),
          command(10110, 0),
          command(10730, 0),
          command(20730, 0, [0]),
          command(10110, 1),
          command(20732, 0),
        ]
      },
    )
    assert.deepEqual(indentFor(lintProject(directory, { encoding: 'cp932' }).diagnostics), [])
  })

  it('flags content indented at the opener depth inside a block', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [command(12010, 0), command(10110, 0), command(22011, 0)]
    })
    const diagnostics = indentFor(lintProject(directory, { encoding: 'cp932' }).diagnostics)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'hint')
    assert.equal(diagnostics[0]?.location?.commandIndex, 1)
    assert.equal(
      diagnostics[0]?.message,
      'map #1 event #1 page #1 command #1: indent 0 does not match block depth 1 (editor convention)',
    )
  })

  it('flags a branch separator indented inside its block', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [command(10140, 0, [2]), command(20140, 1, [0]), command(10110, 1), command(20141, 0)]
    })
    const diagnostics = indentFor(lintProject(directory, { encoding: 'cp932' }).diagnostics)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 1)
  })

  it('flags a closer indented inside its block', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [command(12010, 0), command(10110, 1), command(22011, 1)]
    })
    const diagnostics = indentFor(lintProject(directory, { encoding: 'cp932' }).diagnostics)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 2)
  })

  it('flags an indent mismatch inside a common event', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.commonevents = [
        {
          id: 2,
          name: 'loop',
          trigger: 0,
          switchFlag: false,
          switchId: 1,
          eventCommands: [command(12210, 0), command(10110, 0), command(22210, 0)],
        },
      ]
    })
    const diagnostics = indentFor(lintProject(directory, { encoding: 'cp932' }).diagnostics)
    assert.equal(diagnostics.length, 1)
    assert.deepEqual(diagnostics[0]?.location, { file: 'RPG_RT.ldb', commonEventId: 2, commandIndex: 1 })
  })
})


