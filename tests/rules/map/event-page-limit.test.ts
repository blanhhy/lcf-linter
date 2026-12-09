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
const RULE_ID = 'map/event-page-limit'

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports nothing for an event with exactly 100 pages', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      const [event] = map.events
      const [page] = event?.pages ?? []
      if (event === undefined || page === undefined) return
      event.pages = Array.from({ length: 100 }, (_, index) => ({ ...page, id: index + 1 }))
    })
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports a warning for an event with 101 pages', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const [event] = map.events
      const [page] = event?.pages ?? []
      if (event === undefined || page === undefined) return
      event.pages = Array.from({ length: 101 }, (_, index) => ({ ...page, id: index + 1 }))
    })
    const { diagnostics } = lintProject(directory, { encoding: 'cp932' })
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.ruleId, RULE_ID)
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(diagnostic?.location?.file, 'Map0001.lmu')
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 has 101 pages, the limit is 100 (editor limit)',
    )
  })
})
