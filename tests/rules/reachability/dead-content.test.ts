import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { Database, EventCommand } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-dead-content-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

const SHOW_MESSAGE = 10110
const UNPAIRED_END_BRANCH = 22011

function command(code: number, parameters: number[] = []): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

function project(directory: string) {
  return lintProject(directory, { encoding: 'cp932' }).diagnostics
}

describe('reachability rules', () => {
  it('reports a page whose switch is never written as a hint', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      const page = map.events[0]?.pages[0]
      if (page === undefined) return
      page.condition.flags.switchA = true
      page.condition.switchAId = 42
      page.eventCommands = [command(SHOW_MESSAGE)]
    })
    const findings = project(directory).filter((diagnostic) => diagnostic.ruleId === 'reachability/dead-page')
    assert.equal(findings.length, 1)
    assert.equal(findings[0]?.severity, 'info')
    assert.deepEqual(findings[0]?.location, { file: 'Map0001.lmu', mapId: 1, eventId: 1, pageId: 1 })
    assert.match(findings[0]?.message ?? '', /never become active/)
  })

  it('reports a call-only common event nothing calls as info', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database: Database) => {
      database.commonevents = [
        {
          ...defaultRecord('CommonEvent', '2k'),
          id: 1,
          name: 'orphan',
          trigger: 5,
          switchFlag: false,
          switchId: 0,
          eventCommands: [command(SHOW_MESSAGE)],
        },
      ] as Database['commonevents']
    })
    const findings = project(directory).filter(
      (diagnostic) => diagnostic.ruleId === 'reachability/dead-common-event',
    )
    assert.equal(findings.length, 1)
    assert.equal(findings[0]?.severity, 'info')
    assert.match(findings[0]?.message ?? '', /common event #1 "orphan" never runs/)
  })

  it('keeps a switch-triggered common event that a command calls directly', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database: Database) => {
      database.commonevents = [
        {
          ...defaultRecord('CommonEvent', '2k'),
          id: 1,
          name: 'kept',
          trigger: 1,
          switchFlag: true,
          switchId: 42,
          eventCommands: [command(SHOW_MESSAGE)],
        },
      ] as Database['commonevents']
    }, (map) => {
      const page = map.events[0]?.pages[0]
      if (page === undefined) return
      page.eventCommands = [command(12330, [0, 1])]
    })
    const findings = project(directory).filter(
      (diagnostic) => diagnostic.ruleId === 'reachability/dead-common-event',
    )
    assert.deepEqual(findings, [])
  })

  it('counts a call only when the caller can run', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database: Database) => {
      database.commonevents = [
        {
          ...defaultRecord('CommonEvent', '2k'),
          id: 1,
          name: 'called from dead code',
          trigger: 5,
          switchFlag: false,
          switchId: 0,
          eventCommands: [command(SHOW_MESSAGE)],
        },
      ] as Database['commonevents']
    }, (map) => {
      const page = map.events[0]?.pages[0]
      if (page === undefined) return
      page.condition.flags.switchA = true
      page.condition.switchAId = 7
      page.eventCommands = [command(12330, [0, 1])]
    })
    const findings = project(directory).filter(
      (diagnostic) => diagnostic.ruleId === 'reachability/dead-common-event',
    )
    assert.equal(findings.length, 1)
    assert.match(findings[0]?.message ?? '', /common event #1 "called from dead code" never runs/)
  })

  it('reports nothing for a project whose content is reachable', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory)
    const reachabilityFindings = project(directory).filter((diagnostic) =>
      diagnostic.ruleId.startsWith('reachability/'),
    )
    assert.deepEqual(reachabilityFindings, [])
  })

  it('caps an error inside a page that can never activate at warning', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      const page = map.events[0]?.pages[0]
      if (page === undefined) return
      page.condition.flags.switchA = true
      page.condition.switchAId = 42
      page.eventCommands = [command(UNPAIRED_END_BRANCH), command(SHOW_MESSAGE)]
    })
    const diagnostics = project(directory).filter(
      (diagnostic) => diagnostic.ruleId === 'blocks/unpaired-closer',
    )
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'warning')
    assert.doesNotMatch(diagnostics[0]?.message ?? '', /unreachable code/)
  })
})


