import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'structure/engine-mismatch'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-engine-'))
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

  it('reports an error for a 2k3 layout whose system.ldbId says 2k', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.system.ldbId = 2000
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.ruleId, RULE_ID)
    assert.equal(diagnostic?.severity, 'error')
    assert.equal(diagnostic?.location?.file, 'RPG_RT.ldb')
    assert.equal(
      diagnostic?.message,
      'system.ldbId is 2000 (2k) but classes or battleranimations are non-empty (2k3 layout)',
    )
  })

  it('reports an error for a system.ldbId of 2003 with an empty 2k3 table set', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.battleranimations = []
    })
    const diagnostics = lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((d) => d.ruleId === RULE_ID)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'error')
    assert.equal(
      diagnostics[0]?.message,
      'system.ldbId is 2003 (2k3) but classes and battleranimations are empty (2k layout)',
    )
  })
})
