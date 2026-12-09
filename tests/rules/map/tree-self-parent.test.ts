import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'map/tree-self-parent'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-tree-'))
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

  it('reports a warning for a map whose parent is itself', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, undefined, (treeMap) => {
      treeMap.maps[0] = { ...treeMap.maps[0]!, parentMap: 1 }
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.ruleId, RULE_ID)
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(diagnostic?.location?.file, 'RPG_RT.lmt')
    assert.equal(
      diagnostic?.message,
      'map #1 has its parent set to itself',
    )
  })
})
