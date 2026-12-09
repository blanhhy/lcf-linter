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
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-if-structure-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

const RULE_ID = 'commands/conditional-branch-structure'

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

// parameters[5] = 1 marks a conditional the editor wrote with an else.
const withElse = [0, 0, 0, 0, 0, 1]

describe(RULE_ID, () => {
  it('accepts the shape the editor writes, with and without an else', () => {
    assert.deepEqual(
      lint([command(12010), command(12010, 1), command(12110, 2), command(10, 2), command(22011, 1), command(10, 1), command(22011)]),
      [],
    )
    assert.deepEqual(
      lint([command(12010, 0, withElse), command(10, 1), command(22010), command(10, 1), command(22011)]),
      [],
    )
  })

  it('warns when the else sits deeper than its conditional', () => {
    const diagnostics = lint([
      command(12010, 0, withElse),
      command(10110, 1),
      command(10, 1),
      command(22010, 2),
      command(10110, 3),
      command(10, 3),
      command(22011, 0),
    ])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'warning')
    assert.deepEqual(diagnostics[0]?.location, {
      file: 'Map0001.lmu',
      mapId: 1,
      eventId: 1,
      pageId: 1,
      commandIndex: 3,
    })
    assert.match(diagnostics[0]?.message ?? '', /this else sits at indent 2, but the conditional at command #0 sits at indent 0/)
    assert.match(diagnostics[0]?.message ?? '', /runs unconditionally/)
  })

  it('warns when the else sits shallower than its conditional', () => {
    const diagnostics = lint([
      command(12010, 1, withElse),
      command(10, 2),
      command(22010, 0),
      command(10, 1),
      command(22011, 1),
    ])
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /this else sits at indent 0, but the conditional at command #0 sits at indent 1/)
  })

  it('warns about a second else', () => {
    const diagnostics = lint([
      command(12010, 0, withElse),
      command(10, 1),
      command(22010, 0),
      command(10, 1),
      command(22010, 0),
      command(10, 1),
      command(22011, 0),
    ])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 4)
    assert.match(diagnostics[0]?.message ?? '', /this is else #2 of the conditional at command #0/)
    assert.match(diagnostics[0]?.message ?? '', /never runs/)
  })

  it('warns when the end sits at another indent than its conditional', () => {
    const diagnostics = lint([command(12010), command(10110, 1), command(10, 1), command(22011, 1)])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 3)
    assert.match(diagnostics[0]?.message ?? '', /the conditional end sits at indent 1, but the conditional at command #0 sits at indent 0/)
  })

  it('warns when the has-else flag promises an else that is missing', () => {
    const diagnostics = lint([command(12010, 0, withElse), command(10, 1), command(22011, 0)])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 0)
    assert.match(diagnostics[0]?.message ?? '', /parameters\[5\] = 1, which tells the editor an else exists, but no 22010 follows/)
  })

  it('warns when an else exists but the has-else flag is clear', () => {
    const diagnostics = lint([
      command(12010, 0, [0, 0, 0, 0, 0, 0]),
      command(10, 1),
      command(22010, 0),
      command(10, 1),
      command(22011, 0),
    ])
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /writes an else at command #2, but parameters\[5\] is 0/)
  })

  it('leaves battle conditionals to the other rules', () => {
    assert.deepEqual(
      lint([command(13310), command(10, 1), command(23310), command(10, 1), command(23311)]),
      [],
    )
  })
})
