import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { CommonEvent, EventCommand } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'database/unnamed-target'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-unnamed-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[]): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

function commonEvent(id: number, name: string, eventCommands: EventCommand[] = []): CommonEvent {
  return {
    ...(defaultRecord('CommonEvent', '2k3') as unknown as CommonEvent),
    id,
    name,
    trigger: 0,
    switchFlag: false,
    switchId: 1,
    eventCommands,
  }
}

function ruleDiagnostics(directory: string) {
  return lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID)
}

describe(RULE_ID, () => {
  it('reports nothing for a clean project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3')
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports a constant call to an unnamed common event', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.commonevents = [commonEvent(3, '', [command(12330, [0, 3, 1])])]
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'hint')
    assert.equal(
      diagnostics[0]?.message,
      'common event #3 command #0: command 12330 reads common event #3, which has no name; the editor cannot tell it apart from unused records',
    )
  })

  it('stays silent when the common event has a name', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.commonevents = [commonEvent(3, 'Intro', [command(12330, [0, 3, 1])])]
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports a single switch and counts unnamed records in a range', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.switches = [
        { ...defaultRecord('Switch', '2k3'), id: 1, name: '' },
        { ...defaultRecord('Switch', '2k3'), id: 2, name: '' },
        { ...defaultRecord('Switch', '2k3'), id: 3, name: 'Named' },
      ]
      database.commonevents = [
        commonEvent(1, 'Set', [command(10210, [0, 1, 1, 0]), command(10210, [1, 2, 3, 0])]),
      ]
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 2)
    assert.equal(
      diagnostics[0]?.message,
      'common event #1 command #0: command 10210 reads switch #1, which has no name; the editor cannot tell it apart from unused records',
    )
    assert.equal(
      diagnostics[1]?.message,
      'common event #1 command #1: command 10210 reads switch #2, which has no name; the editor cannot tell it apart from unused records',
    )
  })

  it('ignores indirect targets, whose ids are chosen at run time', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.variables = [{ ...defaultRecord('Variable', '2k3'), id: 1, name: '' }]
      database.commonevents = [commonEvent(1, 'Indirect', [command(10220, [2, 1, 1, 0, 0, 1])])]
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports an unnamed switch behind an event page condition', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(
      directory,
      '2k3',
      (database) => {
        database.switches = [{ ...defaultRecord('Switch', '2k3'), id: 1, name: '' }]
      },
      (map) => {
        const page = map.events[0]?.pages[0]
        if (page === undefined) return
        page.condition.flags.switchA = true
        page.condition.switchAId = 1
      },
    )
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.equal(
      diagnostics[0]?.message,
      'event #1 page #1 condition (switch A) reads switch #1, which has no name; the editor cannot tell it apart from unused records',
    )
  })

  it('reports an unnamed trigger switch of a common event', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.switches = [{ ...defaultRecord('Switch', '2k3'), id: 1, name: '' }]
      database.commonevents = [{ ...commonEvent(5, 'Autorun'), trigger: 1, switchFlag: true, switchId: 1 }]
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.equal(
      diagnostics[0]?.message,
      'common event #5 trigger reads switch #1, which has no name; the editor cannot tell it apart from unused records',
    )
  })
})

