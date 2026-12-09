import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { Database } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'database/terrain-damage-out-of-range'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-terrain-dmg-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function terrain(engine: '2k' | '2k3', damage: number): Database['terrains'][number] {
  return { ...defaultRecord('Terrain', engine), id: 1, name: 'Grass', damage } as unknown as Database['terrains'][number]
}

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('accepts the range limits -10 and 10', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.terrains = [terrain('2k3', -10)]
    })
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
    const other = makeProjectDir()
    writeSyntheticProject(other, '2k3', (database) => {
      database.terrains = [terrain('2k3', 10)]
    })
    assert.deepEqual(lintProject(other, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports a hint for damage above 10 in a 2k3 project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.terrains = [terrain('2k3', 11)]
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.ruleId, RULE_ID)
    assert.equal(diagnostic?.severity, 'hint')
    assert.match(diagnostic?.message ?? '', /damage is 11, outside the editor range -10\.\.10/)
    assert.match(diagnostic?.message ?? '', /undefined behavior/)
  })

  it('reports damage below -10 in a 2k project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      database.terrains = [terrain('2k', -11)]
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.ruleId, RULE_ID)
  })
})
