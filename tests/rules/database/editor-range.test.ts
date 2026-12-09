import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { Database } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'database/editor-range'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-editor-range-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function findingsOf(directory: string) {
  return lintProject(directory, { encoding: 'cp932' }).diagnostics.filter(
    (diagnostic) => diagnostic.ruleId === RULE_ID,
  )
}

function enemy(maxSp: number): Database['enemies'][number] {
  return { ...defaultRecord('Enemy', '2k3'), id: 1, name: 'Slime', maxSp } as unknown as Database['enemies'][number]
}

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k3 project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3')
    assert.deepEqual(findingsOf(directory), [])
  })

  it('accepts the limits of the enemy ranges', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.enemies = [enemy(9999)]
    })
    assert.deepEqual(findingsOf(directory), [])
  })

  it('reports a hint for a maxSp above the editor range', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.enemies = [enemy(10000)]
    })
    const findings = findingsOf(directory)
    assert.equal(findings.length, 1)
    assert.equal(findings[0]?.severity, 'hint')
    assert.match(
      findings[0]?.message ?? '',
      /Enemies #1 "Slime": maxSp is 10000, outside the editor range 0\.\.9999; the runtime stores and uses it as it is/,
    )
  })

  it('reports an item price above the editor range', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.items = [
        { ...defaultRecord('Item', '2k3'), id: 2, name: 'Potion', price: 1000000 } as unknown as Database['items'][number],
      ]
    })
    const findings = findingsOf(directory)
    assert.equal(findings.length, 1)
    assert.match(findings[0]?.message ?? '', /Items #2 "Potion": price is 1000000, outside the editor range 0\.\.999999/)
  })

  it('reports a state priority below 1 and an actor level above 99', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.states = [
        { ...defaultRecord('State', '2k3'), id: 3, name: 'Poison', priority: 0 } as unknown as Database['states'][number],
      ]
      database.actors = [
        { ...defaultRecord('Actor', '2k3'), id: 4, name: 'Hero', finalLevel: 100 } as unknown as Database['actors'][number],
      ]
    })
    const messages = findingsOf(directory).map((finding) => finding.message)
    assert.equal(messages.length, 2)
    assert.ok(messages.some((message) => message.includes('States #3 "Poison": priority is 0')))
    assert.ok(messages.some((message) => message.includes('Actors #4 "Hero": finalLevel is 100')))
  })

  it('reports a troop with more members than the editor allows', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      const members = Array.from({ length: 10 }, (_, index) => ({
        ...defaultRecord('TroopMember', '2k3'),
        id: index + 1,
        enemyId: 1,
        x: index,
        y: 0,
      }))
      database.troops = [
        { ...defaultRecord('Troop', '2k3'), id: 6, name: 'Horde', members } as unknown as Database['troops'][number],
      ]
    })
    const findings = findingsOf(directory)
    assert.equal(findings.length, 1)
    assert.match(findings[0]?.message ?? '', /Troops #6 "Horde": has 10 members, over the editor limit of 8/)
  })

  it('reports a terrain encounter rate above 500', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      database.terrains = [
        { ...defaultRecord('Terrain', '2k'), id: 5, name: 'Grass', encounterRate: 501 } as unknown as Database['terrains'][number],
      ]
    })
    const findings = findingsOf(directory)
    assert.equal(findings.length, 1)
    assert.match(findings[0]?.message ?? '', /Terrain #5 "Grass": encounterRate is 501/)
  })
})

