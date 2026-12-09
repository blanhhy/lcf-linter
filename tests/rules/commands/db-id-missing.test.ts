import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { Database, EventCommand, MapUnit, Troop } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import { runtimeOfEngine } from '../../../src/runtimes/index.js'
import { toDiagnostics } from '../../../src/rules/types.js'
import { dbIdMissing } from '../../../src/rules/commands/db-id-missing.js'
import { loadProject } from '../../../src/project/load.js'
import type { Project } from '../../../src/model/project.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'commands/db-id-missing'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-db-id-'))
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

// The rule is registered by the lead; exercising check() directly keeps this
// test independent of src/rules/registry/commands.ts.
function ruleDiagnostics(directory: string) {
  const project = loadProject(directory, { encoding: 'cp932' })
  return toDiagnostics(dbIdMissing, dbIdMissing.check(project, { runtime: runtimeOfEngine(project.engine) }), runtimeOfEngine(project.engine))
}

function troopWith(engine: '2k' | '2k3', commands: EventCommand[]): Troop {
  const page = { ...defaultRecord('TroopPage', engine), id: 1, eventCommands: commands }
  return {
    ...defaultRecord('Troop', engine),
    id: 1,
    name: 'Ambush',
    members: [],
    pages: [page],
  } as unknown as Troop
}

describe(RULE_ID, () => {
  it('reports nothing for a clean 2k and 2k3 project', () => {
    const twoK = makeProjectDir()
    writeSyntheticProject(twoK, '2k')
    assert.deepEqual(ruleDiagnostics(twoK), [])

    const twoK3 = makeProjectDir()
    writeSyntheticProject(twoK3, '2k3')
    assert.deepEqual(ruleDiagnostics(twoK3), [])
  })

  it('reports a missing literal actor once, with the command location', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [
        command(10420, [1, 9, 1, 0, 0, 0]),
        command(10110, []),
      ])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.ruleId, RULE_ID)
    assert.equal(diagnostics[0]?.severity, 'hint')
    assert.deepEqual(diagnostics[0]?.location, {
      file: 'Map0001.lmu',
      mapId: 1,
      eventId: 1,
      pageId: 1,
      commandIndex: 0,
    })
    const message = diagnostics[0]?.message ?? ''
    assert.match(message, /^map #1 event #1 page #1 command #0: command 10420 ChangeLevel \(parameters\[1\]\) references Actor #9/)
    assert.match(message, /the runtime reports an invalid actor and the command does nothing/)
  })

  it('does not report actor commands whose actor comes from the party or a variable', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [
        command(10410, [0, 9, 0, 0, 0, 0]), // whole party
        command(10410, [2, 9, 0, 0, 0, 0]), // actor id in variable 9
      ])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports a missing item id in ChangeItems only for the literal mode', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [
        command(10320, [0, 0, 9, 0, 1]),
        command(10320, [0, 1, 9, 0, 1]), // item id comes from variable 9
      ])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /command 10320 ChangeItems \(parameters\[2\]\) references Item #9/)
    assert.match(diagnostics[0]?.message ?? '', /the runtime ignores the item/)
  })

  it('reports a missing skill id inside ChangeSkills', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [
        command(10440, [1, 1, 0, 0, 9]),
        command(10440, [1, 1, 0, 1, 9]), // skill id comes from variable 9
      ])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /command 10440 ChangeSkills \(parameters\[4\]\) references Skill #9/)
    assert.match(diagnostics[0]?.message ?? '', /the runtime skips the skill/)
  })

  it('reports missing state, class, battle command, chipset and animation ids', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [
        command(10480, [1, 1, 0, 9]),
        command(1008, [1, 1, 9, 0, 0, 0, 0]),
        command(1009, [1, 1, 9, 1]),
        command(11710, [9]),
        command(11210, [9, 1, 0, 0]),
      ])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.deepEqual(
      diagnostics.map((diagnostic) => diagnostic.location?.commandIndex),
      [0, 1, 2, 3, 4],
    )
    const messages = diagnostics.map((diagnostic) => diagnostic.message)
    assert.match(messages[0] ?? '', /State #9/)
    assert.match(messages[1] ?? '', /Class #9/)
    assert.match(messages[2] ?? '', /Battle Command #9/)
    assert.match(messages[3] ?? '', /Chipset #9/)
    assert.match(messages[4] ?? '', /Animation #9/)
    for (const diagnostic of diagnostics) assert.equal(diagnostic.severity, 'hint')
  })

  it('checks the item-id tail of OpenShop', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [command(10720, [0, 0, 0, 0, 1, 9])])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /command 10720 OpenShop \(parameters\[5\]\) references Item #9/)
    assert.match(diagnostics[0]?.message ?? '', /the runtime drops the item from the shop/)
  })

  it('checks the class and battle-command slots in a 2k project as well', () => {
    const twoK = makeProjectDir()
    writeSyntheticProject(twoK, '2k', undefined, (map) => {
      setCommands(map, [
        command(1008, [1, 1, 9, 0, 0, 0, 0]),
        command(1009, [1, 1, 9, 1]),
      ])
    })
    assert.deepEqual(
      ruleDiagnostics(twoK).map((diagnostic) => diagnostic.location?.commandIndex),
      [0, 1],
    )
  })

  it('groups repeated identical references inside one command list', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [
        command(10410, [1, 9, 0, 0, 0, 0]),
        command(10110, []),
        command(10410, [1, 9, 0, 0, 0, 0]),
      ])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 0)
    assert.match(diagnostics[0]?.message ?? '', /2 occurrences, first at command 10410/)
  })

  it('checks state and animation ids in battle event pages', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      database.troops = [troopWith('2k3', [command(13130, [0, 0, 9]), command(13260, [9, 0, 0, 0])])]
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 2)
    assert.deepEqual(diagnostics.map((diagnostic) => diagnostic.location), [
      { file: 'RPG_RT.ldb' },
      { file: 'RPG_RT.ldb' },
    ])
    assert.match(diagnostics[0]?.message ?? '', /^Troop #1 page #1 command #0: command 13130 ChangeMonsterCondition \(parameters\[2\]\) references State #9/)
    assert.match(diagnostics[1]?.message ?? '', /^Troop #1 page #1 command #1: command 13260 ShowBattleAnimation_B \(parameters\[0\]\) references Animation #9/)
  })

  it('does not throw when the database is missing', () => {
    const project: Project = {
      directory: '',
      engine: '2k',
      encoding: 'cp932',
      maps: [],
      saves: [],
      loadFailures: [],
    }
    assert.deepEqual(dbIdMissing.check(project, { runtime: runtimeOfEngine(project.engine) }), [])
  })
})
