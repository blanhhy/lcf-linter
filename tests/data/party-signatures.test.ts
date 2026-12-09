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
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-party-'))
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

function findingsFor(
  engine: '2k' | '2k3',
  runtime: string,
  eventCommands: EventCommand[],
  ruleId: string,
) {
  return lintCommands(engine, runtime, eventCommands).filter((diagnostic) => diagnostic.ruleId === ruleId)
}

describe('party command signatures', () => {
  it('accepts legal party and system command parameters', () => {
    const commands = [
      command(10320, [0, 0, 1, 0, 5]),
      command(10330, [0, 0, 1]),
      command(10420, [0, 1, 1, 0, 1, 0]),
      command(10430, [0, 1, 0, 0, 0, 1]),
      command(10440, [0, 1, 0, 0, 1]),
      command(10450, [0, 1, 0, 0, 1]),
      command(10470, [0, 1, 0, 0, 1]),
      command(10490, [0, 1]),
      command(10650, [0, 0]),
      command(10660, [0, 0, 100, 100, 50]),
      command(10670, [0, 100, 100, 50]),
      command(10680, [0, 0]),
      command(10690, [0, 0]),
    ]

    assert.deepEqual(findingsFor('2k3', 'rpg_rt_2k3', commands, ENUM_RULE), [])
    assert.deepEqual(findingsFor('2k3', 'rpg_rt_2k3', commands, RANGE_RULE), [])
  })

  it('accepts every operation, target, and operand mode the manuals describe', () => {
    const variants = [
      command(10320, [1, 1, 1, 1, 10000]),
      command(10330, [1, 1, 1]),
      command(10420, [1, 1, 0, 1, 10000, 0]),
      command(10420, [2, 1, 1, 0, 1, 1]),
      command(10430, [2, 1, 1, 5, 1, 10000]),
      command(10440, [2, 1, 1, 1, 10000]),
      command(10450, [1, 1, 1, 5, 10000]),
      command(10450, [1, 1, 0, 1, 1]),
      command(10470, [2, 1, 1, 1, 10000]),
      command(10490, [2, 1]),
    ]

    assert.deepEqual(findingsFor('2k3', 'rpg_rt_2k3', variants, ENUM_RULE), [])
    assert.deepEqual(findingsFor('2k3', 'rpg_rt_2k3', variants, RANGE_RULE), [])
  })

  it('reports an invalid stat and transition with the matching rule and citation', () => {
    const [stat] = findingsFor(
      '2k3',
      'rpg_rt_2k3',
      [command(10430, [0, 1, 0, 6, 0, 1])],
      ENUM_RULE,
    )
    assert.equal(
      stat?.message,
      'map #1 event #1 page #1 command #0: command 10430 ChangeParameters parameter 3 (stat) is 6; the rpg_rt_2k3 interpreter only handles 0, 1, 2, 3, 4, 5 and does nothing else',
    )

    const [transition] = findingsFor('2k3', 'rpg_rt_2k3', [command(10690, [0, 22])], ENUM_RULE)
    assert.equal(transition?.ruleId, ENUM_RULE)
    assert.match(transition?.message ?? '', /parameter 1 \(transition\) is 22; the rpg_rt_2k3 interpreter only handles 0\.\.21/)
  })

  it('reports editor bounds for fixed values and leaves variable operands inactive', () => {
    const [mp] = findingsFor('2k3', 'rpg_rt_2k3', [command(10470, [0, 1, 0, 0, 10000])], RANGE_RULE)
    assert.equal(mp?.ruleId, RANGE_RULE)
    assert.match(mp?.message ?? '', /parameter 4 \(amount\) is 10000, outside the editor range 1\.\.9999/)

    // In variable mode parameter 4 is a variable id, not a literal item count.
    // The editor-range rule must not interpret it as the fixed-value field.
    assert.deepEqual(
      findingsFor('2k3', 'rpg_rt_2k3', [command(10320, [0, 0, 1, 1, 10000])], RANGE_RULE),
      [],
    )
  })

  it('keeps the RPG Maker 2000 item-count range distinct from 2003', () => {
    const [count] = findingsFor('2k', 'rpg_rt_2k', [command(10320, [0, 0, 1, 0, 100])], RANGE_RULE)
    assert.equal(count?.ruleId, RANGE_RULE)
    assert.match(count?.message ?? '', /parameter 4 \(amount\) is 100, outside the editor range 0\.\.99/)

    assert.deepEqual(findingsFor('2k', 'rpg_rt_2k', [command(10320, [0, 0, 1, 0, 99])], RANGE_RULE), [])
  })

  it('accepts both endpoints of every fixed-value editor range', () => {
    const currentRanges = [
      command(10320, [0, 0, 1, 0, 1]),
      command(10320, [0, 0, 1, 0, 9999]),
      command(10420, [0, 1, 0, 0, 1, 0]),
      command(10420, [0, 1, 0, 0, 98, 0]),
      command(10430, [0, 1, 0, 0, 0, 1]),
      command(10430, [0, 1, 0, 0, 0, 98]),
      command(10470, [0, 1, 0, 0, 1]),
      command(10470, [0, 1, 0, 0, 9999]),
      command(10660, [0, 0, 0, 50, 50]),
      command(10660, [0, 0, 100, 150, 50]),
      command(10670, [0, 0, 50, 50]),
      command(10670, [0, 100, 150, 50]),
    ]
    assert.deepEqual(findingsFor('2k3', 'rpg_rt_2k3', currentRanges, RANGE_RULE), [])

    const legacyRanges = [
      command(10320, [0, 0, 1, 0, 0]),
      command(10320, [0, 0, 1, 0, 99]),
      command(10420, [0, 1, 0, 0, 0, 0]),
      command(10420, [0, 1, 0, 0, 49, 0]),
      command(10430, [0, 1, 0, 0, 0, 0]),
      command(10430, [0, 1, 0, 0, 0, 999]),
      command(10470, [0, 1, 0, 0, 0]),
      command(10470, [0, 1, 0, 0, 999]),
    ]
    assert.deepEqual(findingsFor('2k', 'rpg_rt_2k', legacyRanges, RANGE_RULE), [])
  })
})
