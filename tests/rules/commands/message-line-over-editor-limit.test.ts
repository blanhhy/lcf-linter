import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand, MapUnit } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-message-editor-limit-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

const RULE_ID = 'commands/message-line-over-editor-limit'

function message(text: string): EventCommand {
  return { code: 10110, indent: 0, string: text, parameters: [] }
}

function continuation(text: string): EventCommand {
  return { code: 20110, indent: 0, string: text, parameters: [] }
}

function setMapCommands(commands: EventCommand[]): (map: MapUnit) => void {
  return (map) => {
    const [page] = map.events[0]?.pages ?? []
    if (page === undefined) return
    page.eventCommands = commands
  }
}

function lintOnlyRule(directory: string) {
  return lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((d) => d.ruleId === RULE_ID)
}

describe(RULE_ID, () => {
  it('accepts 64 typed half-width units and flags 65', () => {
    const ok = makeProjectDir()
    writeSyntheticProject(ok, '2k3', undefined, setMapCommands([message('a'.repeat(64))]))
    assert.deepEqual(lintOnlyRule(ok), [])

    const over = makeProjectDir()
    writeSyntheticProject(over, '2k3', undefined, setMapCommands([message('a'.repeat(65))]))
    const diagnostics = lintOnlyRule(over)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'hint')
    assert.deepEqual(diagnostics[0]?.location, {
      file: 'Map0001.lmu',
      mapId: 1,
      eventId: 1,
      pageId: 1,
      commandIndex: 0,
    })
    assert.equal(
      diagnostics[0]?.message,
      "map #1 event #1 page #1 command #0: message line 1 is 65 half-width units as typed, over the editor's 64-unit input limit for one line (control sequences count as typed, so this can only come from another tool or hand editing)",
    )
  })

  it('counts control sequences by their typed characters', () => {
    // "\v[10]" is six typed characters, so it adds six units here.
    const ok = makeProjectDir()
    writeSyntheticProject(ok, '2k3', undefined, setMapCommands([message('a'.repeat(58) + '\\v[10]')]))
    assert.deepEqual(lintOnlyRule(ok), [])

    const over = makeProjectDir()
    writeSyntheticProject(over, '2k3', undefined, setMapCommands([message('a'.repeat(60) + '\\v[10]')]))
    const diagnostics = lintOnlyRule(over)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /is 66 half-width units as typed/)
  })

  it('counts a full-width character as two typed units', () => {
    const ok = makeProjectDir()
    writeSyntheticProject(ok, '2k3', undefined, setMapCommands([message('あ'.repeat(32))]))
    assert.deepEqual(lintOnlyRule(ok), [])

    const over = makeProjectDir()
    writeSyntheticProject(over, '2k3', undefined, setMapCommands([message('あ'.repeat(33))]))
    const diagnostics = lintOnlyRule(over)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /is 66 half-width units as typed/)
  })

  it('checks continuation lines too', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(
      directory,
      '2k3',
      undefined,
      setMapCommands([message('short'), continuation('a'.repeat(65))]),
    )
    const diagnostics = lintOnlyRule(directory)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 1)
    assert.match(diagnostics[0]?.message ?? '', /message line 2 is 65 half-width units as typed/)
  })
})
