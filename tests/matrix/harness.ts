import type { Database, Event, EventCommand, EventPage, MapUnit, TroopPage } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import type { Diagnostic } from '../../src/diagnostics/diagnostic.js'
import type { Engine, Project } from '../../src/model/project.js'
import { runRules } from '../../src/rules/index.js'
import { runtimeOfEngine } from '../../src/runtimes/index.js'

export function command(code: number, parameters: number[] = [], string = ''): EventCommand {
  return { code, indent: 0, string, parameters }
}

export interface ProjectSpec {
  engine?: Engine
  database?: (database: Database) => void
  /** Commands placed in page 1 of map event 1 on map 1. */
  mapCommands?: EventCommand[]
  /** Commands placed in common event 1 (created when present). */
  commonEventCommands?: EventCommand[]
  /** Commands placed in page 1 of troop 1; the troop gets `troopMembers` members. */
  troopCommands?: EventCommand[]
  troopMembers?: number
  map?: (map: MapUnit) => void
}

const MAP_WIDTH = 20
const MAP_HEIGHT = 15

export function buildProject(spec: ProjectSpec = {}): Project {
  const engine = spec.engine ?? '2k3'
  const database = defaultRecord('Database', engine) as unknown as Database
  database.system.ldbId = engine === '2k' ? 2000 : 2003
  database.actors = [{ ...defaultRecord('Actor', engine), id: 1, name: 'Hero' }] as Database['actors']
  database.items = [{ ...defaultRecord('Item', engine), id: 1, name: 'Potion' }] as Database['items']
  database.switches = [{ ...defaultRecord('Switch', engine), id: 1, name: 'Start' }] as Database['switches']
  database.commonevents = []
  database.troops = []

  const map = defaultRecord('MapUnit', engine) as unknown as MapUnit
  map.chipsetId = 1
  map.width = MAP_WIDTH
  map.height = MAP_HEIGHT
  map.lowerLayer = new Array<number>(MAP_WIDTH * MAP_HEIGHT).fill(0)
  map.upperLayer = new Array<number>(MAP_WIDTH * MAP_HEIGHT).fill(0)
  const page = { ...defaultRecord('EventPage', engine), id: 1, eventCommands: spec.mapCommands ?? [] } as EventPage
  const event = { ...defaultRecord('Event', engine), id: 1, name: 'guard', x: 3, y: 4, pages: [page] } as Event
  map.events = [event]
  spec.map?.(map)

  if (spec.commonEventCommands !== undefined) {
    database.commonevents = [
      {
        ...defaultRecord('CommonEvent', engine),
        id: 1,
        name: 'shared',
        trigger: 0,
        switchFlag: false,
        switchId: 1,
        eventCommands: spec.commonEventCommands,
      },
    ] as Database['commonevents']
  }

  if (spec.troopCommands !== undefined) {
    const members = Array.from({ length: spec.troopMembers ?? 3 }, (_, index) => ({
      ...defaultRecord('TroopMember', engine),
      id: index + 1,
      enemyId: index + 1,
      x: 10,
      y: 10,
      invisible: false,
    }))
    const troopPage = { ...defaultRecord('TroopPage', engine), id: 1, eventCommands: spec.troopCommands } as TroopPage
    database.troops = [
      {
        ...defaultRecord('Troop', engine),
        id: 1,
        name: 'Slimes',
        members,
        pages: [troopPage],
      },
    ] as Database['troops']
  }

  spec.database?.(database)

  return {
    directory: '<memory>',
    engine,
    encoding: 'cp932',
    database,
    maps: [{ fileName: 'Map0001.lmu', mapId: 1, unit: map }],
    saves: [],
    loadFailures: [],
  }
}

export function lintSpec(spec: ProjectSpec): Diagnostic[] {
  const project = buildProject(spec)
  return runRules(project, runtimeOfEngine(project.engine))
}

export function findingsOf(diagnostics: Diagnostic[], ruleId: string): Diagnostic[] {
  return diagnostics.filter((diagnostic) => diagnostic.ruleId === ruleId)
}
