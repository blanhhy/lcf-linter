import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { Database } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'database/hp-zero-monster'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-hp0-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function enemy(engine: '2k' | '2k3', maxHp: number): Database['enemies'][number] {
  return { ...defaultRecord('Enemy', engine), id: 1, name: 'Slime', maxHp } as unknown as Database['enemies'][number]
}

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k3 project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3')
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports nothing for an enemy with positive HP', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.enemies = [enemy('2k3', 100)]
    })
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports a 2k enemy with maxHp 0 as well', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      database.enemies = [enemy('2k', 0)]
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.ruleId, RULE_ID)
    assert.match(diagnostics[0]?.message ?? '', /Enemies #1 "Slime": maxHp is 0/)
  })

  it('reports a warning for a 2k3 enemy with maxHp 0', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.enemies = [enemy('2k3', 0)]
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.ruleId, RULE_ID)
    assert.equal(diagnostic?.severity, 'warning')
    assert.match(diagnostic?.message ?? '', /Enemies #1 "Slime": maxHp is 0/)
  })
})
