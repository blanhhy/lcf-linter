import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { CommonEvent, EventCommand, MapUnit } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'commands/showchoice-limits'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-showchoice-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[], indent = 0, string = ''): EventCommand {
  return { code, indent, string, parameters }
}

function choice(cancelType: number, optionTexts: string[]): EventCommand[] {
  const commands: EventCommand[] = [command(10140, [cancelType])]
  optionTexts.forEach((text, index) => {
    commands.push(command(20140, [index], 1, text))
    commands.push(command(10110, [], 2))
  })
  commands.push(command(20141, []))
  return commands
}

function setCommands(map: MapUnit, commands: EventCommand[]): void {
  const page = map.events[0]?.pages[0]
  if (page !== undefined) page.eventCommands = commands
}

function commonEvent(id: number, eventCommands: EventCommand[]): CommonEvent {
  return { id, name: `ce-${id}`, trigger: 0, switchFlag: false, switchId: 1, eventCommands }
}

function ruleDiagnostics(directory: string) {
  return lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID)
}

describe(RULE_ID, () => {
  it('reports nothing for a two-option choice', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, choice(0, ['Yes', 'No']))
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports nothing at the four-option boundary', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, choice(0, ['One', 'Two', 'Three', 'Four']))
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('does not report gaps before the last filled option', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, choice(0, ['', '', 'Only option 3']))
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('does not count empty entries after the last filled option', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, choice(0, ['One', 'Two', 'Three', 'Four', '']))
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('does not count the cancel branch as a fifth option', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, choice(5, ['One', 'Two', 'Three', 'Four', 'Cancel']))
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('excludes a filled cancel branch beyond the options named in the choice text', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const commands = choice(5, ['Yes', 'No', 'Cancel'])
      const [first] = commands
      if (first !== undefined) first.string = 'Yes/No'
      setCommands(map, commands)
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('keeps a cancel that points back into the options', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const commands = choice(2, ['Yes', 'No'])
      const [first] = commands
      if (first !== undefined) first.string = 'Yes/No'
      setCommands(map, commands)
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports a fifth option branch', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [command(10110, []), ...choice(0, ['One', 'Two', 'Three', 'Four', 'Five'])])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.severity, 'hint')
    assert.equal(diagnostic?.location?.commandIndex, 1)
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #1: command 10140 ShowChoice has 5 options, over the editor limit of 4; the editor only offers four option slots, and options past the fourth cannot be selected',
    )
  })

  it('reports an oversized choice inside a common event', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      database.commonevents = [commonEvent(3, choice(0, ['1', '2', '3', '4', '5', '6']))]
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commonEventId, 3)
    assert.match(
      diagnostics[0]?.message ?? '',
      /^common event #3 command #0: command 10140 ShowChoice has 6 options/,
    )
  })

  it('reports option text longer than 16 glyphs', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, choice(0, ['A'.repeat(17)]))
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.severity, 'hint')
    assert.equal(diagnostic?.location?.commandIndex, 1)
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #1: command 20140 ShowChoiceOption option 1 has 17 glyphs, over the editor limit of 16 characters; the editor input stops at 16, so a longer value can only come from another tool or a hand edit',
    )
  })

  it('does not report exactly 16 full-width glyphs', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, choice(0, ['あ'.repeat(16)]))
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('counts full-width and half-width glyphs equally', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, choice(0, ['あ'.repeat(17)]))
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /has 17 glyphs, over the editor limit of 16/)
  })

  it('does not count control codes as glyphs', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, choice(0, ['\\c[1]' + 'A'.repeat(16)]))
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })
})
