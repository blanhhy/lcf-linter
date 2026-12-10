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
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-this-event-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

const RULE_ID = 'interpreter/this-event-in-common-event'
const THIS_EVENT = 10005

function command(code: number, parameters: number[]): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

const VIOLATING_COMMANDS: EventCommand[] = [
  command(10860, [THIS_EVENT, 0, 1, 2, 0]),
  command(11210, [1, THIS_EVENT, 0, 0]),
  command(11320, [THIS_EVENT, 31, 0, 0, 31, 10, 1]),
  command(11330, [THIS_EVENT, 0, 0, 0, 0]),
  command(12010, [6, THIS_EVENT, 0, 0, 0, 0]),
  command(12330, [1, THIS_EVENT, 1]),
  command(10220, [0, 0, 0, 4, 6, THIS_EVENT, 0]),
  command(10870, [THIS_EVENT, 10001, 0]),
  command(10870, [10001, THIS_EVENT, 0]),
  command(12320, []),
]

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('reports a warning for ThisEvent in each confirmed slot of a common event', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.commonevents = [
        {
          id: 1,
          name: 'shared',
          trigger: 0,
          switchFlag: false,
          switchId: 1,
          eventCommands: [...VIOLATING_COMMANDS, command(11330, [10001, 0, 0, 0, 0])],
        },
      ]
    })
    const diagnostics = lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((d) => d.ruleId === RULE_ID)
    assert.equal(diagnostics.length, VIOLATING_COMMANDS.length)
    for (const [index, diagnostic] of diagnostics.entries()) {
      assert.equal(diagnostic.severity, 'warning')
      assert.deepEqual(diagnostic.location, { file: 'RPG_RT.ldb', commonEventId: 1, commandIndex: index })
    }
    const [first] = diagnostics
    assert.equal(
      first?.message,
      'common event #1 command #0 has command 10860 with ThisEvent (10005) in eventId (ChangeEventLocation), but a common event has no map parent, so the command is skipped',
    )
  })

  it('does not flag MoveEvent when the event id comes from a variable', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      database.commonevents = [
        {
          id: 1,
          name: 'shared',
          trigger: 0,
          switchFlag: false,
          switchId: 1,
          eventCommands: [command(11330, [THIS_EVENT, 0, 0x100, 0, 0])],
        },
      ]
    })
    assert.deepEqual(
      lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((d) => d.ruleId === RULE_ID),
      [],
    )
  })

  it('does not flag parameter slots whose mode nibble selects a variable', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      database.commonevents = [
        {
          id: 1,
          name: 'shared',
          trigger: 0,
          switchFlag: false,
          switchId: 1,
          eventCommands: [
            command(10870, [THIS_EVENT, 10001, 0x1]),
            command(10220, [0, 0, 0, 4, 7, THIS_EVENT, 0]),
          ],
        },
      ]
    })
    assert.deepEqual(
      lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((d) => d.ruleId === RULE_ID),
      [],
    )
  })

  it('does not flag the same ThisEvent commands inside a map event', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const [page] = map.events[0]?.pages ?? []
      if (page === undefined) return
      page.eventCommands = VIOLATING_COMMANDS
    })
    assert.deepEqual(
      lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((d) => d.ruleId === RULE_ID),
      [],
    )
  })
})

