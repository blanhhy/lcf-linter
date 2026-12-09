import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { Database } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'database/field-out-of-range'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-db-field-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function record<T>(name: string, engine: '2k' | '2k3'): T {
  return defaultRecord(name, engine) as unknown as T
}

function item(engine: '2k' | '2k3', id: number, type: number): Database['items'][number] {
  return { ...record<Database['items'][number]>('Item', engine), id, name: 'Thing', type }
}

function state(engine: '2k' | '2k3', id: number, spChangeVal: number): Database['states'][number] {
  return { ...record<Database['states'][number]>('State', engine), id, name: 'Poison', spChangeVal }
}

function enemy(engine: '2k' | '2k3', id: number, actions: Database['enemies'][number]['actions']) {
  return {
    ...record<Database['enemies'][number]>('Enemy', engine),
    id,
    name: 'Slime',
    maxHp: 100,
    actions,
  }
}

function action(engine: '2k' | '2k3', id: number, kind: number): Database['enemies'][number]['actions'][number] {
  return { ...record<Database['enemies'][number]['actions'][number]>('EnemyAction', engine), id, kind }
}

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('accepts enum members and the documented range limits', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.items = [item('2k3', 1, 6)]
      database.states = [state('2k3', 1, 999)]
      database.actors[0]!.initialLevel = 1
      database.actors[0]!.finalLevel = 99
    })
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports one enum violation with the record id', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      database.items = [item('2k', 3, 12)]
      // Keep the record reachable so the rule's hint severity is exercised,
      // not the [unused record] downgrade.
      const [actor] = database.actors
      if (actor !== undefined) actor.initialEquipment.weaponId = 3
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.ruleId, RULE_ID)
    assert.equal(diagnostic?.severity, 'hint')
    assert.match(diagnostic?.message ?? '', /items #3: type is 12/)
    assert.match(diagnostic?.message ?? '', /not one of the editor-defined values 0\.\.10/)
  })

  it('reports a numeric value outside the editor range', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      database.states = [state('2k', 1, -5)]
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.ruleId, RULE_ID)
    assert.match(diagnostics[0]?.message ?? '', /states #1: spChangeVal is -5, outside the editor range 0\.\.999/)
  })

  it('ignores fields the 2k layout does not store', () => {
    const twoK = makeProjectDir()
    writeSyntheticProject(twoK, '2k', (database) => {
      database.skills = [
        { ...record<Database['skills'][number]>('Skill', '2k'), id: 1, name: 'Fire', spType: 9 },
      ]
    })
    // spType is a 2k3 field: the 2k layout has no slot for it, the loader clears
    // whatever the decoder put there, and the runtime never reads it.
    assert.deepEqual(lintProject(twoK, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports at most one finding per structure, field and record', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      database.enemies = [
        enemy('2k', 5, [action('2k', 1, 9), action('2k', 2, 8)]),
        enemy('2k', 6, [action('2k', 3, 7)]),
      ]
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    const found = diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID)
    assert.equal(found.length, 2)
    assert.match(found[0]?.message ?? '', /enemies #5: actions\[0\]\.kind is 9/)
    assert.match(found[1]?.message ?? '', /enemies #6: actions\[0\]\.kind is 7/)
  })
})
