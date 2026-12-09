import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'database/id-out-of-range'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-id-'))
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

  it('reports a 2k3 record id above 9999 as info', () => {
    const allowed = makeProjectDir()
    writeSyntheticProject(allowed, '2k3', (database) => {
      const [item] = database.items
      if (item !== undefined) item.id = 9999
    })
    assert.deepEqual(lintProject(allowed, { encoding: 'cp932' }).diagnostics, [])

    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      const [item] = database.items
      if (item !== undefined) item.id = 10000
    })
    const [diagnostic] = lintProject(directory, { encoding: 'cp932' }).diagnostics
    assert.equal(diagnostic?.severity, 'info')
    assert.equal(
      diagnostic?.message,
      'items: 1 record(s) above the editor limit of 9999 (ids 10000..10000); the runtime loads them, and the editor cannot submit a value above 9999, so the list stays usable as it is',
    )
  })

  it('reports a 2k record id above 5000 as info', () => {
    const allowed = makeProjectDir()
    writeSyntheticProject(allowed, '2k', (database) => {
      const [item] = database.items
      if (item !== undefined) item.id = 5000
    })
    assert.deepEqual(lintProject(allowed, { encoding: 'cp932' }).diagnostics, [])

    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      const [item] = database.items
      if (item !== undefined) item.id = 5001
    })
    const [diagnostic] = lintProject(directory, { encoding: 'cp932' }).diagnostics
    assert.equal(diagnostic?.severity, 'info')
    assert.match(diagnostic?.message ?? '', /above the editor limit of 5000/)
  })
})

