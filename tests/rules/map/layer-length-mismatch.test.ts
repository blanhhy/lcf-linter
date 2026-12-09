import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-map-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})
const RULE_ID = 'map/layer-length-mismatch'

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports an error for a lower layer shorter than width x height', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      map.lowerLayer = map.lowerLayer.slice(0, -1)
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.ruleId, RULE_ID)
    assert.equal(diagnostic?.severity, 'error')
    assert.equal(diagnostic?.location?.file, 'Map0001.lmu')
    assert.equal(diagnostic?.message, 'map #1 lowerLayer has 299 tiles, expected width x height = 300')
  })

  it('reports an error for an upper layer longer than width x height', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      map.upperLayer = [...map.upperLayer, 0]
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.ruleId, RULE_ID)
    assert.equal(diagnostics[0]?.message, 'map #1 upperLayer has 301 tiles, expected width x height = 300')
  })
})
