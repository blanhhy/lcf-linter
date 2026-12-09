import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { CommonEventTrigger, defaultRecord, type EventCommand, type MapUnit, type TreeMap } from 'rpgrt'
import type { Database } from 'rpgrt'
import { analyzeUsage, getUsage, usedRecords, type DbTable } from '../../src/analysis/usage.js'
import type { Engine, Project } from '../../src/model/project.js'
import { loadProject } from '../../src/project/load.js'
import { writeSyntheticProject } from '../fixtures/synthetic-project.js'

const directories: string[] = []

function tempDirectory(prefix: string): string {
  const directory = mkdtempSync(join(tmpdir(), `lcflint-${prefix}-`))
  directories.push(directory)
  return directory
}

after(() => {
  for (const directory of directories) rmSync(directory, { recursive: true, force: true })
})

function base<T>(recordName: string, engine: Engine): T {
  return defaultRecord(recordName, engine) as unknown as T
}

function load(
  prefix: string,
  engine: Engine,
  mutateDatabase?: (database: Database) => void,
  mutateMap?: (map: MapUnit) => void,
  mutateTree?: (treeMap: TreeMap) => void,
): Project {
  const directory = tempDirectory(prefix)
  writeSyntheticProject(directory, engine, mutateDatabase, mutateMap, mutateTree)
  return loadProject(directory, { encoding: 'cp932' })
}

function actor(engine: Engine, id: number, name: string, extra: Partial<Database['actors'][number]> = {}): Database['actors'][number] {
  return { ...base<Database['actors'][number]>('Actor', engine), id, name, ...extra }
}

function skill(id: number, name: string, extra: Partial<Database['skills'][number]> = {}): Database['skills'][number] {
  return { ...base<Database['skills'][number]>('Skill', '2k'), id, name, ...extra }
}

function has(usage: ReturnType<typeof analyzeUsage>, table: DbTable, id: number): boolean {
  return usage.used.get(table)?.has(id) ?? false
}

describe('database usage', () => {
  it('treats the starting party as a root and follows class skills transitively', () => {
    const project = load('usage-party', '2k3', (database) => {
      database.actors = [actor('2k3', 1, 'Hero', { classId: 1 }), actor('2k3', 2, 'Ghost', { classId: 2 })]
      database.classes = [{
        ...base<Database['classes'][number]>('Class', '2k3'),
        id: 1,
        name: 'Mage',
        skills: [{ id: 1, level: 1, skillId: 1 }],
      }]
      database.skills = [skill(1, 'Fire')]
    })
    const usage = getUsage(project)
    assert.equal(has(usage, 'actors', 1), true)
    assert.equal(has(usage, 'classes', 1), true)
    assert.equal(has(usage, 'skills', 1), true)
    // Actor 2 is not in the party, so neither it nor its (missing) class is used.
    assert.equal(has(usage, 'actors', 2), false)
    assert.equal(usage.unused.get('actors')?.has(2), true)
    assert.equal(usedRecords(project).get('skills')?.has(1), true)
  })

  it('walks troop -> enemy -> action -> skill from a random-encounter troop', () => {
    const project = load('usage-troop', '2k', (database) => {
      database.enemies = [{
        ...base<Database['enemies'][number]>('Enemy', '2k'),
        id: 1,
        name: 'Slime',
        actions: [{
          ...base<Database['enemies'][number]['actions'][number]>('EnemyAction', '2k'),
          id: 1,
          kind: 1,
          skillId: 1,
        }],
      }]
      database.troops = [{
        ...base<Database['troops'][number]>('Troop', '2k'),
        id: 1,
        name: 'Slimes',
        members: [{
          ...base<Database['troops'][number]['members'][number]>('TroopMember', '2k'),
          id: 1,
          enemyId: 1,
        }],
      }]
      database.skills = [skill(1, 'Slime Attack')]
    }, undefined, (treeMap) => {
      treeMap.maps[0]!.encounters = [{
        ...base<TreeMap['maps'][number]['encounters'][number]>('Encounter', '2k'),
        id: 1,
        troopId: 1,
      }]
    })
    const usage = getUsage(project)
    assert.equal(has(usage, 'troops', 1), true)
    assert.equal(has(usage, 'enemies', 1), true)
    assert.equal(has(usage, 'skills', 1), true)
  })

  it('uses literal ids from event commands as roots (10410 actor, 10320 item)', () => {
    const project = load('usage-commands', '2k', (database) => {
      database.actors.push(actor('2k', 2, 'Guest'))
      database.items.push({ ...base<Database['items'][number]>('Item', '2k'), id: 2, name: 'Elixir' })
    }, (map) => {
      const commands = map.events[0]!.pages[0]!.eventCommands
      commands.push({ ...base<EventCommand>('EventCommand', '2k'), code: 10410, parameters: [1, 2] })
      commands.push({ ...base<EventCommand>('EventCommand', '2k'), code: 10320, parameters: [1, 0, 2] })
    })
    const usage = getUsage(project)
    assert.equal(has(usage, 'actors', 2), true)
    assert.equal(has(usage, 'items', 2), true)
  })

  it('treats a variable-indirected table as uncertain and does not flag its records', () => {
    const project = load('usage-dynamic', '2k', (database) => {
      database.actors.push(actor('2k', 2, 'Guest'))
    }, (map) => {
      // 10410 mode 2: actor id comes from a variable.
      map.events[0]!.pages[0]!.eventCommands.push({
        ...base<EventCommand>('EventCommand', '2k'),
        code: 10410,
        parameters: [2, 1],
      })
    })
    const usage = getUsage(project)
    assert.equal(usage.uncertain.has('actors'), true)
    assert.equal(usage.unused.get('actors')?.has(2), false)
  })

  it('terminates on a self-referencing enemy action cycle and reports the cycle members unused', () => {
    const project = load('usage-cycle', '2k', (database) => {
      database.enemies = [{
        ...base<Database['enemies'][number]>('Enemy', '2k'),
        id: 2,
        name: 'Ouroboros',
        actions: [{
          ...base<Database['enemies'][number]['actions'][number]>('EnemyAction', '2k'),
          id: 1,
          kind: 2,
          enemyId: 2,
        }],
      }]
      database.troops = [{
        ...base<Database['troops'][number]>('Troop', '2k'),
        id: 2,
        name: 'Ouroboros',
        members: [{
          ...base<Database['troops'][number]['members'][number]>('TroopMember', '2k'),
          id: 1,
          enemyId: 2,
        }],
      }]
    })
    const usage = getUsage(project)
    assert.equal(usage.used.get('enemies')?.has(2), false)
    assert.equal(usage.unused.get('enemies')?.has(2), true)
    assert.equal(usage.unused.get('troops')?.has(2), true)
  })

  it('reaches a battle command through an actor and the class battler animation', () => {    const project = load('usage-battle', '2k3', (database) => {
      database.actors = [actor('2k3', 1, 'Hero', { classId: 1, battleCommands: [1] })]
      database.classes = [{
        ...base<Database['classes'][number]>('Class', '2k3'),
        id: 1,
        name: 'Fighter',
        battlerAnimation: 2,
        battleCommands: [2],
      }]
      database.battlecommands = {
        ...base<Database['battlecommands']>('BattleCommands', '2k3'),
        commands: [
          { ...base<Database['battlecommands']['commands'][number]>('BattleCommand', '2k3'), id: 1, name: 'Attack' },
          { ...base<Database['battlecommands']['commands'][number]>('BattleCommand', '2k3'), id: 2, name: 'Defend' },
        ],
      }
      database.battleranimations.push({
        ...base<Database['battleranimations'][number]>('BattlerAnimation', '2k3'),
        id: 2,
        name: 'Fighter',
      })
    })
    const usage = getUsage(project)
    assert.equal(has(usage, 'battlecommands', 1), true)
    assert.equal(has(usage, 'battlecommands', 2), true)
    assert.equal(has(usage, 'battleranimations', 2), true)
  })

  it('treats autorun and parallel common events as roots, but not call-only ones', () => {
    const project = load('usage-common-events', '2k', (database) => {
      database.commonevents = [
        {
          ...base<Database['commonevents'][number]>('CommonEvent', '2k'),
          id: 1,
          name: 'Autorun',
          trigger: CommonEventTrigger.automatic,
        },
        {
          ...base<Database['commonevents'][number]>('CommonEvent', '2k'),
          id: 2,
          name: 'Call only',
          trigger: CommonEventTrigger.call,
        },
      ]
    })
    const usage = getUsage(project)
    assert.equal(has(usage, 'commonevents', 1), true)
    assert.equal(has(usage, 'commonevents', 2), false)
    assert.equal(usage.unused.get('commonevents')?.has(2), true)
  })
})
