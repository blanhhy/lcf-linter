import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'
import type { MapUnit } from 'rpgrt'

const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-map-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})
const RULE_ID = 'map/size-out-of-range'

function resize(map: MapUnit, width: number, height: number): void {
  map.width = width
  map.height = height
  map.lowerLayer = new Array<number>(width * height).fill(0)
  map.upperLayer = new Array<number>(width * height).fill(0)
}

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports nothing for a 500x15 map at the documented bounds', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => resize(map, 500, 15))
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports a warning for a width below 20', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => resize(map, 19, 15))
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.ruleId, RULE_ID)
    assert.equal(diagnostic?.severity, 'hint')
    assert.equal(diagnostic?.location?.file, 'Map0001.lmu')
    assert.equal(diagnostic?.message, 'map #1 width 19 outside 20..500 (editor limit)')
  })

  it('reports a warning for a height above 500', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => resize(map, 20, 501))
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.ruleId, RULE_ID)
    assert.equal(diagnostics[0]?.message, 'map #1 height 501 outside 15..500 (editor limit)')
  })
})


