import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { analyzeReachability } from '../../src/analysis/reachability.js'
import type { Project } from '../../src/model/project.js'

function command(code: number, ...parameters: number[]): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

const TELEPORT = 10810
const RECALL = 10830
const CONTROL_SWITCHES = 10210
const CALL_EVENT = 12330
const SHOW_MESSAGE = 10110

interface PageSpec {
  switchA?: number
  commands?: EventCommand[]
}

interface MapSpec {
  id: number
  pages?: PageSpec[]
}

interface CommonEventSpec {
  trigger: number
  switchFlag?: boolean
  switchId?: number
  commands?: EventCommand[]
}

interface TroopPageSpec {
  switchA?: number
  commands?: EventCommand[]
}

function fakeProject(
  maps: MapSpec[],
  options: {
    startMap?: number
    commonEvents?: CommonEventSpec[]
    troopCommands?: EventCommand[]
    troopPages?: TroopPageSpec[]
    items?: Array<{ type: number; switchId: number }>
    skills?: Array<{ type: number; switchId: number }>
    enemies?: Array<{ switchOn?: number; switchOff?: number }>
  } = {},
): Project {
  const commonEvents = options.commonEvents ?? []
  return {
    directory: 'synthetic',
    engine: '2k',
    encoding: 'cp932',
    database: {
      commonevents: commonEvents.map((event, index) => ({
        id: index + 1,
        name: `ce${index + 1}`,
        trigger: event.trigger,
        switchFlag: event.switchFlag ?? false,
        switchId: event.switchId ?? 0,
        eventCommands: event.commands ?? [],
      })),
      troops: [
        {
          id: 1,
          name: 'T',
          members: [],
          pages: (options.troopPages ?? (options.troopCommands === undefined ? [] : [{ commands: options.troopCommands }])).map(
            (page, index) => ({
              id: index + 1,
              condition: {
                flags: { switchA: page.switchA !== undefined },
                switchAId: page.switchA ?? 0,
              },
              eventCommands: page.commands ?? [],
            }),
          ),
        },
      ],
      items: (options.items ?? []).map((item, index) => ({ id: index + 1, type: item.type, switchId: item.switchId })),
      skills: (options.skills ?? []).map((skill, index) => ({ id: index + 1, type: skill.type, switchId: skill.switchId })),
      enemies: (options.enemies ?? []).map((enemy, index) => ({
        id: index + 1,
        actions: [
          {
            kind: 1,
            switchOn: enemy.switchOn !== undefined,
            switchOnId: enemy.switchOn ?? 0,
            switchOff: enemy.switchOff !== undefined,
            switchOffId: enemy.switchOff ?? 0,
          },
        ],
      })),
    },
    treeMap: {
      start: { partyMapId: options.startMap ?? 1, partyX: 0, partyY: 0 },
      maps: maps.map((map) => ({ id: map.id, name: `Map${map.id}` })),
    },
    maps: maps.map((map) => ({
      fileName: `Map${String(map.id).padStart(4, '0')}.lmu`,
      mapId: map.id,
      unit: {
        events: [
          {
            id: 1,
            name: 'e',
            x: 0,
            y: 0,
            pages: (map.pages ?? [{}]).map((page, index) => ({
              id: index + 1,
              condition: {
                flags: { switchA: page.switchA !== undefined },
                switchAId: page.switchA ?? 0,
              },
              eventCommands: page.commands ?? [],
            })),
          },
        ],
      },
    })),
    saves: [],
    loadFailures: [],
  } as unknown as Project
}

describe('analyzeReachability: maps', () => {
  it('marks a map dead when no constant teleport reaches it', () => {
    const project = fakeProject([
      { id: 1, pages: [{ commands: [command(TELEPORT, 3)] }] },
      { id: 2 },
      { id: 3 },
    ])
    const report = analyzeReachability(project)
    assert.deepEqual(
      report.deadMaps.map((map) => map.mapId),
      [2],
    )
    assert.equal(report.scope({ file: 'Map0002.lmu', mapId: 2 }), false)
  })

  it('does not judge maps when a variable RecallToLocation (10830) exists', () => {
    const project = fakeProject([{ id: 1, pages: [{ commands: [command(RECALL, 1)] }] }, { id: 2 }])
    const report = analyzeReachability(project)
    assert.deepEqual(report.deadMaps, [])
    assert.equal(report.scope({ file: 'Map0002.lmu', mapId: 2 }), undefined)
  })

  it('follows a const-folded RecallToLocation (10830) target', () => {
    const project = fakeProject(
      [
        { id: 1, pages: [{ commands: [command(10220, 0, 9, 9, 0, 0, 7), command(RECALL, 9)] }] },
        { id: 2 },
        { id: 7 },
      ],
      { startMap: 1 },
    )
    const report = analyzeReachability(project)
    assert.deepEqual(
      report.deadMaps.map((map) => map.mapId),
      [2],
    )
  })

  it('treats a teleport inside a common event as an edge from any map', () => {
    const project = fakeProject([{ id: 1 }, { id: 5 }], {
      commonEvents: [{ trigger: 1, commands: [command(TELEPORT, 5)] }],
    })
    const report = analyzeReachability(project)
    assert.deepEqual(report.deadMaps, [])
  })

  it('treats every map as unknown when the start map is unset', () => {
    const project = fakeProject([{ id: 1 }, { id: 2 }], { startMap: 0 })
    const report = analyzeReachability(project)
    assert.deepEqual(report.deadMaps, [])
    assert.equal(report.scope({ file: 'Map0002.lmu', mapId: 2 }), undefined)
  })
})

describe('analyzeReachability: pages', () => {
  it('marks a page dead when its switch is never written', () => {
    const project = fakeProject([
      { id: 1, pages: [{ commands: [command(TELEPORT, 2)] }] },
      { id: 2, pages: [{ switchA: 42, commands: [command(SHOW_MESSAGE)] }] },
    ])
    const report = analyzeReachability(project)
    assert.equal(report.deadPages.length, 1)
    assert.deepEqual(report.deadPages[0]?.location, {
      file: 'Map0002.lmu',
      mapId: 2,
      eventId: 1,
      pageId: 1,
    })
    assert.match(report.deadPages[0]?.reason ?? '', /no command writes it/)
    assert.equal(report.scope({ file: 'Map0002.lmu', mapId: 2, eventId: 1, pageId: 1 }), false)
  })

  it('keeps the page alive when some command switches that switch ON', () => {
    const project = fakeProject([
      { id: 1, pages: [{ commands: [command(TELEPORT, 2), command(CONTROL_SWITCHES, 0, 42, 42, 0)] }] },
      { id: 2, pages: [{ switchA: 42, commands: [command(SHOW_MESSAGE)] }] },
    ])
    assert.deepEqual(analyzeReachability(project).deadPages, [])
  })

  it('keeps the page alive when some command toggles that switch', () => {
    const project = fakeProject([
      { id: 1, pages: [{ commands: [command(CONTROL_SWITCHES, 0, 42, 42, 2)] }] },
    ])
    assert.deepEqual(analyzeReachability(project).deadPages, [])
  })

  it('marks the page dead when only OFF writes exist', () => {
    const project = fakeProject([
      { id: 1, pages: [{ commands: [command(TELEPORT, 2), command(CONTROL_SWITCHES, 0, 42, 42, 1)] }] },
      { id: 2, pages: [{ switchA: 42, commands: [command(SHOW_MESSAGE)] }] },
    ])
    const report = analyzeReachability(project)
    assert.match(report.deadPages[0]?.reason ?? '', /only OFF writes exist/)
  })

  it('reports nothing when the switch write cannot be resolved statically', () => {
    const project = fakeProject([
      { id: 1, pages: [{ commands: [command(CONTROL_SWITCHES, 2, 1, 1, 1)] }] },
      { id: 2, pages: [{ switchA: 42, commands: [command(SHOW_MESSAGE)] }] },
    ])
    assert.deepEqual(analyzeReachability(project).deadPages, [])
  })

  it('counts switch writes inside troop pages', () => {
    const project = fakeProject(
      [
        { id: 1, pages: [{ commands: [command(TELEPORT, 2)] }] },
        { id: 2, pages: [{ switchA: 42, commands: [command(SHOW_MESSAGE)] }] },
      ],
      { troopCommands: [command(CONTROL_SWITCHES, 0, 42, 42, 0)] },
    )
    assert.deepEqual(analyzeReachability(project).deadPages, [])
  })

  it('marks a troop page dead when no command opens its switch', () => {
    const project = fakeProject([{ id: 1 }], {
      troopPages: [{ switchA: 42, commands: [command(SHOW_MESSAGE)] }],
    })
    const report = analyzeReachability(project)
    assert.deepEqual(report.deadPages, [
      {
        location: { file: 'RPG_RT.ldb', troopId: 1, troopPageId: 1 },
        reason: 'switch #42 is required to be ON but no command writes it',
      },
    ])
    assert.equal(report.scope({ file: 'RPG_RT.ldb', troopId: 1, troopPageId: 1 }), false)
  })

  it('keeps a troop page alive when an item of the switch type opens its switch', () => {
    const project = fakeProject([{ id: 1 }], {
      troopPages: [{ switchA: 42, commands: [command(SHOW_MESSAGE)] }],
      items: [{ type: 10, switchId: 42 }],
    })
    assert.deepEqual(analyzeReachability(project).deadPages, [])
  })

  it('ignores an item that is not of the switch type', () => {
    const project = fakeProject([{ id: 1 }], {
      troopPages: [{ switchA: 42, commands: [command(SHOW_MESSAGE)] }],
      items: [{ type: 0, switchId: 42 }],
    })
    assert.equal(analyzeReachability(project).deadPages.length, 1)
  })

  it('keeps a troop page alive when an enemy action opens its switch', () => {
    const project = fakeProject([{ id: 1 }], {
      troopPages: [{ switchA: 42, commands: [command(SHOW_MESSAGE)] }],
      enemies: [{ switchOn: 42 }],
    })
    assert.deepEqual(analyzeReachability(project).deadPages, [])
  })
})

describe('analyzeReachability: common events', () => {
  it('marks a call-only common event dead when nothing calls it', () => {
    const project = fakeProject([{ id: 1 }], {
      commonEvents: [{ trigger: 5, commands: [command(SHOW_MESSAGE)] }, { trigger: 1 }],
    })
    const report = analyzeReachability(project)
    assert.deepEqual(
      report.deadCommonEvents.map((event) => event.id),
      [1],
    )
    assert.equal(report.scope({ file: 'RPG_RT.ldb', commonEventId: 1 }), false)
    assert.equal(report.scope({ file: 'RPG_RT.ldb', commonEventId: 2 }), true)
  })

  it('keeps a common event called with CallEvent 12330 alive', () => {
    const project = fakeProject([{ id: 1, pages: [{ commands: [command(CALL_EVENT, 0, 1)] }] }], {
      commonEvents: [{ trigger: 5 }],
    })
    assert.deepEqual(analyzeReachability(project).deadCommonEvents, [])
  })

  it('marks a switched auto-run common event dead when the switch never turns on', () => {
    const project = fakeProject([{ id: 1 }], {
      commonEvents: [{ trigger: 1, switchFlag: true, switchId: 9, commands: [command(SHOW_MESSAGE)] }],
    })
    const report = analyzeReachability(project)
    assert.deepEqual(
      report.deadCommonEvents.map((event) => event.id),
      [1],
    )
  })
})
