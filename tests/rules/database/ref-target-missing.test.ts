import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { Database } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'database/ref-target-missing'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-ref-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports nothing for a clean 2k3 project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3')
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports a hint when an actor initial equipment points to a deleted item', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      const [actor] = database.actors
      if (actor !== undefined) actor.initialEquipment.weaponId = 99
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.ruleId, RULE_ID)
    assert.equal(diagnostic?.severity, 'hint')
    assert.match(diagnostic?.message ?? '', /initialEquipment\.weaponId refers to items #99/)
    assert.match(diagnostic?.message ?? '', /the editor shows a deleted item as None/)
  })

  it('reports a hint for a skill animation that does not exist', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database: Database) => {
      const skill = { ...defaultRecord('Skill', '2k'), id: 1, name: 'Fire', animationId: 42 }
      database.skills = [skill as unknown as Database['skills'][number]]
      // Reachable through the starting actor so the severity stays a hint.
      const [actor] = database.actors
      if (actor !== undefined) actor.skills = [{ id: 1, level: 1, skillId: 1 }]
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.ruleId, RULE_ID)
    assert.equal(diagnostics[0]?.severity, 'hint')
  })

  it('does not check 2k3-only references in a 2k project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      const [actor] = database.actors
      if (actor !== undefined) actor.classId = 5
    })
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })
})

