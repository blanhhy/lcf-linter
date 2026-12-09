import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { Database } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'database/enemy-revive-hidden'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-revive-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function reviveSet(
  engine: '2k' | '2k3',
  invisible: boolean,
  reverseStateEffect: boolean,
): Pick<Database, 'enemies' | 'skills' | 'states' | 'troops'> {
  const deathState = { ...defaultRecord('State', engine), id: 1, name: 'Death' }
  const skill = {
    ...defaultRecord('Skill', engine),
    id: 1,
    name: 'Revive',
    scope: 3,
    stateEffects: [true],
    reverseStateEffect,
  } as unknown as Database['skills'][number]
  const enemy = {
    ...defaultRecord('Enemy', engine),
    id: 1,
    name: 'Cleric',
    maxHp: 500,
    actions: [{ ...defaultRecord('EnemyAction', engine), id: 1, kind: 1, skillId: 1 }],
  } as unknown as Database['enemies'][number]
  const member = { ...defaultRecord('TroopMember', engine), id: 1, enemyId: 1, invisible }
  const troop = {
    ...defaultRecord('Troop', engine),
    id: 1,
    name: 'Ambush',
    members: [member],
  } as unknown as Database['troops'][number]
  return {
    enemies: [enemy],
    skills: [skill],
    states: [deathState as unknown as Database['states'][number]],
    troops: [troop],
  }
}

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k3 project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3')
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports nothing when the revive user is visible', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      Object.assign(database, reviveSet('2k3', false, true))
    })
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports nothing for a 2k3 ally skill without the reverse flag', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      Object.assign(database, reviveSet('2k3', true, false))
    })
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports a hint for an invisible 2k3 enemy whose action list revives', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      Object.assign(database, reviveSet('2k3', true, true))
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.ruleId, RULE_ID)
    assert.equal(diagnostic?.severity, 'hint')
    assert.match(diagnostic?.message ?? '', /members\[0\].*invisible/)
    assert.match(diagnostic?.message ?? '', /undefined behavior/)
  })

  it('reports the same combination in a 2k project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      Object.assign(database, reviveSet('2k', true, true))
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.ruleId, RULE_ID)
  })
})
