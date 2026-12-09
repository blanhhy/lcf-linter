import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-end-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

const RULE_ID = 'blocks/end-placement'

function command(code: number, indent = 0, parameters: number[] = []): EventCommand {
  return { code, indent, string: '', parameters }
}

function lint(commands: readonly EventCommand[], engine: '2k' | '2k3' = '2k3') {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, engine, undefined, (map) => {
    const [page] = map.events[0]?.pages ?? []
    if (page === undefined) return
    page.eventCommands = [...commands]
  })
  return lintProject(directory, { encoding: 'cp932' }).diagnostics.filter(
    (diagnostic) => diagnostic.ruleId === RULE_ID,
  )
}

describe(RULE_ID, () => {
  it('reports nothing when every body ends with End', () => {
    const diagnostics = lint([
      command(10140, 0, [2]),
      command(20140, 0, [0]),
      command(10110, 1),
      command(10, 1),
      command(20140, 0, [1]),
      command(10, 1),
      command(20141, 0),
      command(12010, 0),
      command(12010, 1),
      command(12110, 2),
      command(10, 2),
      command(22011, 1),
      command(10, 1),
      command(22011, 0),
      command(12210, 0),
      command(10, 1),
      command(22210, 0),
    ])
    assert.deepEqual(diagnostics, [])
  })

  it('warns when a branch body does not end with End', () => {
    const diagnostics = lint([command(12010), command(10110, 1), command(22011, 0)])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'warning')
    assert.deepEqual(diagnostics[0]?.location, {
      file: 'Map0001.lmu',
      mapId: 1,
      eventId: 1,
      pageId: 1,
      commandIndex: 0,
    })
    assert.match(diagnostics[0]?.message ?? '', /does not end with End \(10\) at indent 1/)
    assert.match(diagnostics[0]?.message ?? '', /it ends with 10110 ShowMessage at indent 1/)
  })

  it('warns about an End that sits at the main level', () => {
    const diagnostics = lint([
      command(12010),
      command(10110, 1),
      command(10, 1),
      command(22011),
      command(10),
    ])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 4)
    assert.match(diagnostics[0]?.message ?? '', /is not the last command of any block body/)
  })

  it('warns about an End that sits before the end of a body', () => {
    const diagnostics = lint([
      command(12010),
      command(10, 1),
      command(10110, 1),
      command(10, 1),
      command(22011),
    ])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 1)
    assert.match(diagnostics[0]?.message ?? '', /sits before the end of the conditional body/)
  })

  it('warns when a loop body has no End', () => {
    const diagnostics = lint([command(12210), command(12110, 1), command(22210)])
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /the loop body opened here does not end with End/)
  })

  it('checks every option branch of a choice', () => {
    const diagnostics = lint([
      command(10140, 0, [2]),
      command(20140, 0, [0]),
      command(10110, 1),
      command(20140, 0, [1]),
      command(10, 1),
      command(20141),
    ])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 0)
    assert.match(diagnostics[0]?.message ?? '', /the choice body opened here does not end with End/)
  })

  it('accepts a body that only holds the End placeholder', () => {
    const diagnostics = lint([
      command(12010),
      command(10, 1),
      command(22010),
      command(10, 1),
      command(22011),
    ])
    assert.deepEqual(diagnostics, [])
  })

  it('does not require End for the option text of a choice opener', () => {
    const diagnostics = lint([
      command(10140, 0, [1]),
      command(20140, 0, [0]),
      command(10, 1),
      command(20141),
    ])
    assert.deepEqual(diagnostics, [])
  })

  it('treats a stray End inside a nested body as a body command', () => {
    const diagnostics = lint([
      command(12010),
      command(12010, 1),
      command(10, 2),
      command(22011, 1),
      command(10, 1),
      command(22011),
    ])
    assert.deepEqual(diagnostics, [])
  })
})
