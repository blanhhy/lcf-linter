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
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-erase-event-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

const RULE_ID = 'interpreter/erase-event-in-parallel-page'
const PARALLEL = 4

function command(code: number, parameters: number[] = [], indent = 0): EventCommand {
  return { code, indent, string: '', parameters }
}

function withPage(trigger: number, commands: EventCommand[]) {
  return (map: { events: Array<{ pages: Array<{ trigger: number; eventCommands: EventCommand[] }> }> }) => {
    const [page] = map.events[0]?.pages ?? []
    if (page === undefined) return
    page.trigger = trigger
    page.eventCommands = commands
  }
}

describe(RULE_ID, () => {
  it('reports nothing for a clean project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3')
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports a hint for EraseEvent in a parallel page under RPG_RT', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, withPage(PARALLEL, [command(12320), command(10110)]))
    const diagnostics = lintProject(directory, { encoding: 'cp932', runtime: 'rpg_rt_2k3' }).diagnostics.filter(
      (d) => d.ruleId === RULE_ID,
    )
    assert.equal(diagnostics.length, 1)
    const [only] = diagnostics
    assert.equal(only?.severity, 'hint')
    assert.equal(
      only?.message,
      'map #1 event #1 page #1 command #0 is in a page that runs in parallel; Erase Event ends that page rather than only removing the event, so any command after it is skipped',
    )
  })

  it('raises the severity under EasyRPG', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, withPage(PARALLEL, [command(10110), command(12320), command(10120)]))
    const diagnostics = lintProject(directory, { encoding: 'cp932', runtime: 'easyrpg' }).diagnostics.filter(
      (d) => d.ruleId === RULE_ID,
    )
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'warning')
    assert.equal(diagnostics[0]?.location?.commandIndex, 1)
  })

  it('stays silent when the erase is the last thing the page does', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, withPage(PARALLEL, [command(10110), command(12320), command(10)]))
    assert.deepEqual(
      lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((d) => d.ruleId === RULE_ID),
      [],
    )
  })

  it('stays silent when the page ends the event right after the erase', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, withPage(PARALLEL, [command(12320), command(12310), command(10)]))
    assert.deepEqual(
      lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((d) => d.ruleId === RULE_ID),
      [],
    )
  })

  it('stays silent when only comments separate the erase from the end', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, withPage(PARALLEL, [command(12320), command(12410), command(12310)]))
    assert.deepEqual(
      lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((d) => d.ruleId === RULE_ID),
      [],
    )
  })

  it('reports when the page continues after the block that holds the erase', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, withPage(PARALLEL, [command(12010), command(12320), command(10), command(22011), command(10110)]))
    const diagnostics = lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((d) => d.ruleId === RULE_ID)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 1)
  })
  it('asks for an explicit end when the erase ends its block', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(
      directory,
      '2k3',
      undefined,
      withPage(PARALLEL, [command(12010), command(12320, [], 1), command(10, [], 1), command(22011)]),
    )
    const diagnostics = lintProject(directory, { encoding: 'cp932', runtime: 'easyrpg' }).diagnostics.filter(
      (d) => d.ruleId === RULE_ID,
    )
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'hint')
    assert.equal(
      diagnostics[0]?.message,
      'map #1 event #1 page #1 command #1 ends its block in a page that runs in parallel; Erase Event stops such a page, so write End Event Processing after it to show that this is intended',
    )
  })
  it('stays silent when the page is not parallel', () => {
    for (const trigger of [0, 1, 2, 3]) {
      const directory = makeProjectDir()
      writeSyntheticProject(directory, '2k3', undefined, withPage(trigger, [command(12320), command(10110)]))
      assert.deepEqual(
        lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((d) => d.ruleId === RULE_ID),
        [],
      )
    }
  })
})






