import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand, MapUnit } from 'rpgrt'
import { loadProject } from '../../../src/project/load.js'
import { conditionalBranchInvalid } from '../../../src/rules/commands/conditional-branch-invalid.js'
import { toDiagnostics } from '../../../src/rules/types.js'
import { runtimeOfEngine } from '../../../src/runtimes/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'commands/conditional-branch-invalid'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-condbranch-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[]): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

function setCommands(map: MapUnit, commands: EventCommand[]): void {
  const page = map.events[0]?.pages[0]
  if (page !== undefined) page.eventCommands = commands
}

function ruleDiagnostics(directory: string, runtime?: 'rpg_rt_2k' | 'rpg_rt_2k3' | 'easyrpg' | 'maniacs') {
  const project = loadProject(directory, { encoding: 'cp932' })
  const resolved = runtime ?? runtimeOfEngine(project.engine)
  return toDiagnostics(
    conditionalBranchInvalid,
    conditionalBranchInvalid.check(project, { runtime: resolved }),
    resolved,
  ).filter((diagnostic) => diagnostic.ruleId === RULE_ID)
}

function branch(parameters: number[]): EventCommand {
  return command(12010, parameters)
}

describe(RULE_ID, () => {
  it('reports nothing for the ordinary condition types', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [
        branch([0, 1, 0]),
        branch([1, 2, 0, 5, 3]),
        branch([2, 30, 0]),
        branch([3, 100, 1]),
        branch([4, 1, 0]),
        branch([5, 1, 2, 10]),
        branch([6, 3, 2]),
        branch([7, 1]),
        branch([8]),
        branch([9]),
        branch([10, 30, 1]),
        branch([11, 2]),
      ])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('flags an unknown condition type', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => setCommands(map, [branch([13, 1])]))
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'hint')
    assert.match(diagnostics[0]?.message ?? '', /condition type 13/)
  })

  it('flags an operator outside 0-5', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => setCommands(map, [branch([1, 2, 0, 5, 6])]))
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /operator 6/)
  })

  it('flags a timer comparison other than >= and <=', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [branch([2, 30, 2]), branch([10, 30, 3])])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 2)
    assert.match(diagnostics[0]?.message ?? '', /timer 1 with comparison 2/)
    assert.match(diagnostics[1]?.message ?? '', /timer 2 with comparison 3/)
  })

  it('flags a hero condition outside 0-6 and a facing outside 0-3', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [branch([5, 1, 7]), branch([6, 0, 4])])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 2)
    assert.match(diagnostics[0]?.message ?? '', /condition 7/)
    assert.match(diagnostics[1]?.message ?? '', /direction 4/)
  })

  it('escalates an invalid vehicle to a warning', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => setCommands(map, [branch([7, 3])]))
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'warning')
    assert.match(diagnostics[0]?.message ?? '', /vehicle 3/)
  })

  it('flags 2003-only conditions on a 2000 project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [branch([10, 30, 0]), branch([11, 1])])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 2)
    assert.match(diagnostics[0]?.message ?? '', /only exists in 2003/)
    assert.match(diagnostics[1]?.message ?? '', /only Player::IsRPG2k3ECommands/)
  })

  it('does not flag 2003-only conditions on a 2003 project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [branch([10, 30, 0]), branch([11, 1])])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('accepts the Maniacs condition types under the Maniacs runtime', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [
        branch([12, 0]),
        branch([12, 3]),
        branch([13, 5, 0]),
        branch([14, 5, 0, 1, 2]),
        branch([15, 0x11, 1, 2, 0]),
        branch([16, 0, 0, 0, 0, 0, 30, 30, 72]),
      ])
    })
    assert.deepEqual(ruleDiagnostics(directory, 'maniacs'), [])
  })

  it('flags Maniacs condition types outside the patch range', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [branch([17, 0]), branch([12, 4])])
    })
    const diagnostics = ruleDiagnostics(directory, 'maniacs')
    assert.equal(diagnostics.length, 2)
    assert.match(diagnostics[0]?.message ?? '', /condition type 17/)
    assert.match(diagnostics[1]?.message ?? '', /condition 12 with sub-type 4/)
  })

  it('reports Maniacs condition types as unknown on the vanilla runtime', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => setCommands(map, [branch([13, 5, 0])]))
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /condition type 13/)
  })
})
