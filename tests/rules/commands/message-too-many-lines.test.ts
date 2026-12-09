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
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-message-lines-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

const RULE_ID = 'commands/message-too-many-lines'

function message(text: string): EventCommand {
  return { code: 10110, indent: 0, string: text, parameters: [] }
}

function continuation(text: string): EventCommand {
  return { code: 20110, indent: 0, string: text, parameters: [] }
}

function lintOnlyRule(directory: string) {
  return lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((d) => d.ruleId === RULE_ID)
}

describe(RULE_ID, () => {
  it('reports nothing for a clean project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    assert.deepEqual(lintOnlyRule(directory), [])
  })

  it('accepts exactly four lines', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [message('one\ntwo\nthree\nfour')]
    })
    assert.deepEqual(lintOnlyRule(directory), [])
  })

  it('flags five lines in one ShowMessage', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [message('one\ntwo\nthree\nfour\nfive')]
    })
    const diagnostics = lintOnlyRule(directory)
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.severity, 'warning')
    assert.deepEqual(diagnostic?.location, {
      file: 'Map0001.lmu',
      mapId: 1,
      eventId: 1,
      pageId: 1,
      commandIndex: 0,
    })
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: ShowMessage has 5 text lines, but a message window displays at most 4 lines of text',
    )
  })

  it('counts ShowMessage_2 continuations as lines', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [message('one'), continuation('two'), continuation('three'), continuation('four')]
    })
    assert.deepEqual(lintOnlyRule(directory), [])

    const second = makeProjectDir()
    writeSyntheticProject(second, '2k', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [
        message('one'),
        continuation('two'),
        continuation('three'),
        continuation('four'),
        continuation('five'),
      ]
    })
    const diagnostics = lintOnlyRule(second)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 0)
  })

  it('walks common events too', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.commonevents = [
        {
          id: 1,
          name: 'shared',
          trigger: 0,
          switchFlag: false,
          switchId: 1,
          eventCommands: [message('one\ntwo\nthree\nfour\nfive')],
        },
      ]
    })
    const diagnostics = lintOnlyRule(directory)
    assert.equal(diagnostics.length, 1)
    assert.deepEqual(diagnostics[0]?.location, { file: 'RPG_RT.ldb', commonEventId: 1, commandIndex: 0 })
  })
})
