import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand, MapUnit } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'commands/event-target-missing'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-event-target-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[]): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

function addEvent(map: MapUnit, id: number): void {
  const template = map.events[0]
  if (template === undefined) return
  map.events.push({
    ...template,
    id,
    name: `event-${id}`,
    x: template.x + 1,
    y: template.y + 1,
    pages: template.pages.map((page) => ({ ...page, eventCommands: [] })),
  })
}

function setCommands(map: MapUnit, commands: EventCommand[]): void {
  const page = map.events[0]?.pages[0]
  if (page !== undefined) page.eventCommands = commands
}

function ruleDiagnostics(directory: string) {
  return lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID)
}

const MISSING_ID = 9

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports nothing when every literal target exists on the map', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      addEvent(map, 2)
      setCommands(map, [
        command(10860, [2, 0, 1, 2, 0]),
        command(10870, [2, 1]),
        command(11210, [1, 2, 0, 0]),
        command(11320, [2, 31, 0, 0, 31, 10, 1]),
        command(11330, [2, 0, 0, 0, 0]),
        command(12010, [6, 2, 0, 0, 0, 0]),
        command(12330, [1, 2, 1]),
      ])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports one finding for each missing literal target slot', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      addEvent(map, 2)
      setCommands(map, [
        command(10860, [MISSING_ID, 0, 1, 2, 0]),
        command(10870, [MISSING_ID, 8]),
        command(11210, [1, MISSING_ID, 0, 0]),
        command(11320, [MISSING_ID, 31, 0, 0, 31, 10, 1]),
        command(11330, [MISSING_ID, 0, 0, 0, 0]),
        command(12010, [6, MISSING_ID, 0, 0, 0, 0]),
        command(12330, [1, MISSING_ID, 1]),
      ])
    })
    const diagnostics = ruleDiagnostics(directory)
    // 10870 has two slots, so the 7 commands produce 8 findings.
    assert.equal(diagnostics.length, 8)
    assert.deepEqual(
      diagnostics.map((diagnostic) => diagnostic.location?.commandIndex),
      [0, 1, 1, 2, 3, 4, 5, 6],
    )
    for (const diagnostic of diagnostics) {
      assert.equal(diagnostic.severity, 'warning')
    }
    assert.equal(
      diagnostics[0]?.message,
      'map #1 event #1 page #1 command #0: command 10860 ChangeEventLocation (parameters[0]) targets event #9, which does not exist on this map (the runtime skips the command)',
    )
    assert.match(diagnostics[1]?.message ?? '', /command 10870 TradeEventLocations \(parameters\[0\]\) targets event #9/)
    assert.match(diagnostics[2]?.message ?? '', /command 10870 TradeEventLocations \(parameters\[1\]\) targets event #8/)
    assert.equal(
      diagnostics[7]?.message,
      'map #1 event #1 page #1 command #6: command 12330 CallEvent (parameters[1]) targets event #9, which does not exist on this map (the runtime skips the command)',
    )
  })

  it('skips special character ids and ThisEvent (10001-10005) in every slot', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [
        command(10860, [10001, 0, 1, 2, 0]), // player
        command(10860, [10002, 0, 1, 2, 0]), // boat
        command(10860, [10003, 0, 1, 2, 0]), // ship
        command(10860, [10004, 0, 1, 2, 0]), // airship
        command(10860, [10005, 0, 1, 2, 0]),
        command(10870, [10005, 10005]),
        command(11210, [1, 10005, 0, 0]),
        command(11320, [10005, 31, 0, 0, 31, 10, 1]),
        command(11330, [10005, 0, 0, 0, 0]),
        command(12010, [6, 10005, 0, 0, 0, 0]),
        command(12330, [1, 10005, 1]),
      ])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('skips MoveEvent when the event id comes from a variable', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [command(11330, [MISSING_ID, 0, 0x100, 0, 0])])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('routes CallEvent by type and reports a missing page separately', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      addEvent(map, 2)
      setCommands(map, [
        command(12330, [0, 42, 0]), // common event: checked by the common-event rule
        command(12330, [2, MISSING_ID, MISSING_ID]), // indirect: not literal
        command(12330, [1, 2, 3]), // event 2 exists, page 3 does not
      ])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.location?.commandIndex, 2)
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #2: command 12330 CallEvent (parameters[2]) targets page #3 of event #2, which does not exist on that event (the runtime skips the command)',
    )
  })
})
