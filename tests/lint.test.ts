import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { lintProject } from '../src/index.js'
import { writeSyntheticProject } from './fixtures/synthetic-project.js'

const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

describe('lintProject', () => {
  it('reports zero errors for a clean 2k project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    const result = lintProject(directory, { encoding: 'cp932' })
    assert.equal(result.engine, '2k')
    assert.equal(result.encoding, 'cp932')
    assert.deepEqual(result.diagnostics, [])
  })

  it('detects the 2k3 engine from system.ldbId', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3')
    const result = lintProject(directory, { encoding: 'cp932' })
    assert.equal(result.engine, '2k3')
    assert.equal(result.diagnostics.filter((diagnostic) => diagnostic.severity === 'error').length, 0)
  })

  it('reports a corrupted LMU as structure/load-failure', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    writeFileSync(join(directory, 'Map0001.lmu'), 'not an lmu file')
    const result = lintProject(directory, { encoding: 'cp932' })
    assert.equal(result.diagnostics.length, 1)
    const [diagnostic] = result.diagnostics
    assert.equal(diagnostic?.ruleId, 'structure/load-failure')
    assert.equal(diagnostic?.severity, 'error')
    assert.deepEqual(diagnostic?.location, { file: 'Map0001.lmu' })
  })

  it('ignores map tree entries with a non-positive id', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, undefined, (treeMap) => {
      const [info] = treeMap.maps
      if (info === undefined) return
      treeMap.maps = [{ ...info, id: 0, name: 'dummy' }, ...treeMap.maps]
      treeMap.treeOrder = [0, 1]
    })
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports a missing RPG_RT.ldb as a load failure instead of throwing', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    unlinkSync(join(directory, 'RPG_RT.ldb'))
    const result = lintProject(directory, { encoding: 'cp932' })
    assert.ok(
      result.diagnostics.some(
        (diagnostic) =>
          diagnostic.ruleId === 'structure/load-failure' &&
          diagnostic.location?.file === 'RPG_RT.ldb',
      ),
    )
  })
})
