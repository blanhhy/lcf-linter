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
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-commands-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

const RULE_ID = 'interpreter/unknown-code'

function command(code: number, parameters: number[] = []): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports nothing for base codes and EasyRPG codes under the vanilla runtime', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [
        command(10110),
        command(11110, [1, ...new Array<number>(13).fill(0)]),
        command(2002, [0, 0, 0, 0]),
      ]
    })
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports a Maniacs command under a runtime that does not implement it', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [command(3001)]
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    const ours = diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID)
    assert.equal(ours.length, 1)
    assert.equal(
      ours[0]?.message,
      'map #1 event #1 page #1 command #0: command 3001 Get Save Info is a Maniacs command, which this runtime does not implement, so it is skipped',
    )
  })

  it('reports a warning for an unknown original-band code not in the table', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [command(12345)]
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.ruleId, RULE_ID)
  })

  it('reports a warning for an unknown code in the 2000-2999 band that is not an EasyRPG extension', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [command(2054), command(2002, [0, 0, 0, 0])]
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    const ours = diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID)
    assert.equal(ours.length, 1)
    assert.equal(ours[0]?.location?.commandIndex, 0)
  })

  it('does not flag a known EasyRPG extension code', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [command(2002, [0, 0, 0, 0]), command(2058, [0, 0])]
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.deepEqual(
      diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID),
      [],
    )
  })

  it('does not flag a documented Maniac code under the Maniacs runtime', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [command(3001), command(3033)]
    })
    assert.deepEqual(
      lintProject(directory, { encoding: 'cp932', runtime: 'maniacs' }).diagnostics,
      [],
    )
  })

  it('reports a warning for an unknown code in a map event', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = [command(10110), command(10999)]
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.ruleId, RULE_ID)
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
      'map #1 event #1 page #1 command #1: command 10999 is not in the command set of this runtime, so it is skipped',
    )
  })

  it('reports a warning for an unknown code in a common event', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.commonevents = [
        { id: 1, name: 'shared', trigger: 3, switchFlag: false, switchId: 1, eventCommands: [command(12345)] },
      ]
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.ruleId, RULE_ID)
    assert.deepEqual(diagnostic?.location, { file: 'RPG_RT.ldb', commonEventId: 1, commandIndex: 0 })
  })
})

