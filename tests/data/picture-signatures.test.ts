import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { lintProject } from '../../src/index.js'
import { writeSyntheticProject } from '../fixtures/synthetic-project.js'

const ENUM_RULE = 'commands/param-enum-range'
const RANGE_RULE = 'commands/param-editor-range'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-picture-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[]): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

function lintCommands(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, engine, undefined, (map) => {
    const [page] = map.events[0]?.pages ?? []
    if (page === undefined) return
    page.eventCommands = eventCommands
  })
  return lintProject(directory, { encoding: 'cp932', runtime: runtime as never }).diagnostics
}

function findingsFor(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[], ruleId: string) {
  return lintCommands(engine, runtime, eventCommands).filter((diagnostic) => diagnostic.ruleId === ruleId)
}

describe('picture command signatures', () => {
  it('accepts legal Show Picture modes and reports an unknown effect', () => {
    const legacy = command(11110, [1, 0, 320, 240, 0, 100, 0, 0, 100, 100, 100, 100, 0, 4459594])
    const modern = command(11110, [
      1, 0, 320, 240, 0, 100, 0, 0, 100, 100, 100, 100, 0, 1234567, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ])
    assert.deepEqual(findingsFor('2k3', 'rpg_rt_2k3', [legacy, modern], ENUM_RULE), [])
    assert.deepEqual(findingsFor('2k3', 'rpg_rt_2k3', [legacy, modern], RANGE_RULE), [])

    const [effect] = findingsFor(
      '2k3',
      'rpg_rt_2k3',
      [command(11110, [1, 0, 320, 240, 0, 100, 0, 0, 100, 100, 100, 100, 3, 0])],
      ENUM_RULE,
    )
    assert.equal(
      effect?.message,
      'map #1 event #1 page #1 command #0: command 11110 ShowPicture parameter 12 (effectMode) is 3; the rpg_rt_2k3 interpreter only handles 0, 1, 2 and does nothing else',
    )
  })

  it('accepts legal Move Picture values and reports duration beyond the editor limit', () => {
    const legal = command(11120, [1, 0, 320, 240, 0, 100, 0, 1, 100, 100, 100, 100, 0, 0, 1000, 1])
    assert.deepEqual(findingsFor('2k3', 'rpg_rt_2k3', [legal], RANGE_RULE), [])
    const [duration] = findingsFor(
      '2k3',
      'rpg_rt_2k3',
      [command(11120, [1, 0, 320, 240, 0, 100, 0, 1, 100, 100, 100, 100, 0, 0, 1001, 1])],
      RANGE_RULE,
    )
    assert.equal(
      duration?.message,
      'map #1 event #1 page #1 command #0: command 11120 MovePicture parameter 14 (duration) is 1001, outside the editor range 0..1000',
    )
  })

  it('keeps the existing Erase Picture 1.12 mode validation and accepts a legal mode', () => {
    assert.deepEqual(findingsFor('2k3', 'rpg_rt_2k3', [command(11130, [1, 0, 1])], ENUM_RULE), [])
    const [mode] = findingsFor('2k3', 'rpg_rt_2k3', [command(11130, [1, 3, 1])], ENUM_RULE)
    assert.equal(mode?.ruleId, ENUM_RULE)
    assert.match(mode?.message ?? '', /command 11130 ErasePicture parameter 1 \(idType\) is 3;/)
  })

  it('does not validate stack values in mode-dependent effect or legacy slots', () => {
    const show = command(11110, [1, 0, 0, 0, 0, 100, 0, 0, 100, 100, 100, 100, 0, 2147483647])
    const move = command(11120, [1, 0, 0, 0, 2147483647, 100, 0, 2147483647, 100, 100, 100, 100, 0, 2147483647, 0, 0])
    assert.deepEqual(findingsFor('2k', 'rpg_rt_2k', [show, move], ENUM_RULE), [])
    assert.deepEqual(findingsFor('2k', 'rpg_rt_2k', [show, move], RANGE_RULE), [])
  })
})
