import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand, MapUnit } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'commands/showchoice-structure'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-choice-structure-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[], indent = 0, string = ''): EventCommand {
  return { code, indent, string, parameters }
}

// Mirrors what the editor writes: 20140 at the choice's own indent, bodies one
// level deeper, optional cancel branch at index 4, 20141 at the choice's indent.
function choice(cancelType: number, optionTexts: string[], indent = 0): EventCommand[] {
  const commands: EventCommand[] = [
    command(10140, [cancelType], indent, optionTexts.join('/')),
  ]
  optionTexts.forEach((text, index) => {
    commands.push(command(20140, [index], indent, text))
    commands.push(command(10110, [], indent + 1))
  })
  if (cancelType === 5) {
    commands.push(command(20140, [4], indent, ''))
    commands.push(command(10110, [], indent + 1))
  }
  commands.push(command(20141, [], indent))
  return commands
}

function setCommands(map: MapUnit, commands: EventCommand[]): void {
  const page = map.events[0]?.pages[0]
  if (page !== undefined) page.eventCommands = commands
}

function ruleDiagnostics(directory: string) {
  return lintProject(directory, { encoding: 'cp932' }).diagnostics.filter(
    (diagnostic) => diagnostic.ruleId === RULE_ID,
  )
}

describe(RULE_ID, () => {
  it('reports nothing for the editor shape', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [command(10110, []), ...choice(2, ['Yes', 'No'])])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports nothing for a cancel branch', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, choice(5, ['Yes', 'No']))
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports a branch at the wrong indent', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [
        command(10140, [0], 0, 'Yes/No'),
        command(20140, [0], 1, 'Yes'),
        command(20140, [1], 1, 'No'),
        command(20141, [], 0),
      ])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 3)
    assert.equal(diagnostics[0]?.severity, 'warning')
    assert.match(diagnostics[0]?.message ?? '', /sits at indent 1, but its choice at command #0 sits at indent 0/)
  })

  it('reports a choice whose next command is not a branch', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [
        command(10140, [0], 0, 'Yes/No'),
        command(10110, [], 1),
        command(20140, [0], 0, 'Yes'),
        command(20140, [1], 0, 'No'),
        command(20141, [], 0),
      ])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /not an option branch at indent 0/)
  })

  it('reports a duplicated branch index', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [
        command(10140, [0], 0, 'Yes/No'),
        command(20140, [0], 0, 'Yes'),
        command(20140, [0], 0, 'No'),
        command(20141, [], 0),
      ])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /repeats branch 0/)
  })

  it('reports a missing branch between filled option branches', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [
        command(10140, [0], 0, 'One/Two/Three'),
        command(20140, [0], 0, 'One'),
        command(20140, [2], 0, 'Three'),
        command(20141, [], 0),
      ])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /no branch for option 2/)
  })

  it('reports cancel type 5 without the cancel branch', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [
        command(10140, [5], 0, 'Yes/No'),
        command(20140, [0], 0, 'Yes'),
        command(20140, [1], 0, 'No'),
        command(20141, [], 0),
      ])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /cancelling runs nothing/)
  })

  it('reports a cancel branch without cancel type 5', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [
        command(10140, [2], 0, 'Yes/No'),
        command(20140, [0], 0, 'Yes'),
        command(20140, [1], 0, 'No'),
        command(20140, [4], 0, ''),
        command(20141, [], 0),
      ])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /the branch is dead/)
  })

  it('ignores the branches of a nested choice', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const outer = choice(0, ['A', 'B'])
      const nested = choice(0, ['X', 'Y'], 1)
      const branchIndex = outer.findIndex((item) => item.code === 20140)
      setCommands(map, [
        ...outer.slice(0, branchIndex + 1),
        ...nested,
        ...outer.slice(branchIndex + 1),
      ])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })
})
