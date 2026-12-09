import type { Database, Event, EventPage, MapInfo, MapUnit, TreeMap } from 'rpgrt'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defaultRecord, encodeDatabase, encodeMapUnit, encodeTreeMap } from 'rpgrt'
import { createTranscoder } from 'rpgrt/encoding'
import type { Engine } from '../../src/model/project.js'

const MAP_WIDTH = 20
const MAP_HEIGHT = 15
const SHOW_MESSAGE = 10110

function defaults<T>(recordName: string, engine: Engine): T {
  return defaultRecord(recordName, engine) as unknown as T
}

export function writeSyntheticProject(
  directory: string,
  engine: Engine = '2k',
  mutateDatabase?: (database: Database) => void,
  mutateMap?: (map: MapUnit) => void,
  mutateTree?: (treeMap: TreeMap) => void,
  encoding = 'cp932',
): void {
  mkdirSync(directory, { recursive: true })
  const options = { engine, transcoder: createTranscoder(encoding) }

  const database = defaults<Database>('Database', engine)
  database.system.ldbId = engine === '2k' ? 2000 : 2003
  database.actors = [{ ...defaults<Database['actors'][number]>('Actor', engine), id: 1, name: 'Hero' }]
  database.items = [{ ...defaults<Database['items'][number]>('Item', engine), id: 1, name: 'Potion' }]
  database.switches = [{ ...defaults<Database['switches'][number]>('Switch', engine), id: 1, name: 'Start' }]
  database.animations = [{ ...defaults<Database['animations'][number]>('Animation', engine), id: 1, name: 'Hit' }]
  if (engine === '2k3') {
    database.battleranimations = [
      { ...defaults<Database['battleranimations'][number]>('BattlerAnimation', engine), id: 1, name: 'Hero' },
    ]
  }
  mutateDatabase?.(database)

  const message = defaults<EventPage['eventCommands'][number]>('EventCommand', engine)
  const page: EventPage = {
    ...defaults<EventPage>('EventPage', engine),
    id: 1,
    eventCommands: [{ ...message, code: SHOW_MESSAGE, string: 'こんにちは' }],
  }
  const event: Event = { ...defaults<Event>('Event', engine), id: 1, name: 'guard', x: 3, y: 4, pages: [page] }
  const map = defaults<MapUnit>('MapUnit', engine)
  map.chipsetId = 1
  map.width = MAP_WIDTH
  map.height = MAP_HEIGHT
  map.lowerLayer = new Array<number>(MAP_WIDTH * MAP_HEIGHT).fill(0)
  map.upperLayer = new Array<number>(MAP_WIDTH * MAP_HEIGHT).fill(0)
  map.events = [event]
  mutateMap?.(map)

  const treeMap = defaults<TreeMap>('TreeMap', engine)
  const mapInfo: MapInfo = { ...defaults<MapInfo>('MapInfo', engine), id: 1, name: 'Field' }
  treeMap.maps = [mapInfo]
  treeMap.treeOrder = [1]
  treeMap.activeNode = 1
  treeMap.start.partyMapId = 1
  treeMap.start.partyX = 3
  treeMap.start.partyY = 4
  mutateTree?.(treeMap)

  writeFileSync(join(directory, 'RPG_RT.ldb'), encodeDatabase(database, options))
  writeFileSync(join(directory, 'RPG_RT.lmt'), encodeTreeMap(treeMap, options))
  writeFileSync(join(directory, 'Map0001.lmu'), encodeMapUnit(map, options))
}
