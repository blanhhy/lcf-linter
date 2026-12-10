import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { defaultRecord, type EventCommand, type MapUnit, type TreeMap } from 'rpgrt'
import type { Database } from 'rpgrt'
import { getUsage } from '../../../src/analysis/usage.js'
import { runtimeOfEngine } from '../../../src/runtimes/index.js'
import type { Engine, Project } from '../../../src/model/project.js'
import { loadProject } from '../../../src/project/load.js'
import { refTargetMissing } from '../../../src/rules/database/ref-target-missing.js'
import { fieldOutOfRange } from '../../../src/rules/database/field-out-of-range.js'
import { unusedRecord } from '../../../src/rules/database/unused-record.js'
import type { Finding } from '../../../src/rules/types.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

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

function check(project: Project): Finding[] {
  return [...unusedRecord.check(project, { runtime: runtimeOfEngine(project.engine) })] as Finding[]
}

describe('database/unused-record', () => {
  it('reports one info finding per table with unused records', () => {
    const project = load('unused-record', '2k', (database) => {
      database.actors.push(actor('2k', 2, 'Ghost'))
      database.items.push({ ...base<Database['items'][number]>('Item', '2k'), id: 2, name: 'Elixir' })
    })
    const findings = check(project)
    assert.equal(findings.length, 2)

    const actors = findings.find((finding) => finding.message.startsWith('actors:'))
    assert.ok(actors)
    assert.match(actors.message, /actors: 1 unused record \(#2 \(Ghost\)\)/)
    assert.match(actors.message, /informational only/)

    const items = findings.find((finding) => finding.message.startsWith('items:'))
    assert.ok(items)
    assert.match(items.message, /items: 2 unused records \(#1 \(Potion\), #2 \(Elixir\)\)/)
  })

  it('does not report a record reached by an event command', () => {
    const project = load('unused-record-command', '2k', (database) => {
      database.actors.push(actor('2k', 2, 'Guest'))
    }, (map) => {
      map.events[0]!.pages[0]!.eventCommands.push({
        ...base<EventCommand>('EventCommand', '2k'),
        code: 10410,
        parameters: [1, 2],
      })
    })
    const findings = check(project)
    assert.equal(findings.some((finding) => finding.message.startsWith('actors:')), false)
    assert.equal(getUsage(project).used.get('actors')?.has(2), true)
  })

  it('caps the listed ids at ten per table', () => {
    const project = load('unused-record-cap', '2k', (database) => {
      for (let id = 2; id <= 14; id += 1) database.actors.push(actor('2k', id, `Ghost ${String(id)}`))
    })
    const actors = check(project).find((finding) => finding.message.startsWith('actors:'))
    assert.ok(actors)
    assert.match(actors.message, /actors: 13 unused records/)
    assert.match(actors.message, /and 3 more/)
  })

  it('downgrades a missing enemy in an unused troop to info', () => {
    const project = load(
      'unused-record-gate',
      '2k3',
      (database) => {
        const member = (id: number): Database['troops'][number]['members'][number] => ({
          ...base<Database['troops'][number]['members'][number]>('TroopMember', '2k3'),
          id,
          enemyId: 99,
        })
        database.troops = [
          { ...base<Database['troops'][number]>('Troop', '2k3'), id: 1, name: 'Used', members: [member(1)], pages: [] },
          { ...base<Database['troops'][number]>('Troop', '2k3'), id: 2, name: 'Ghost', members: [member(1)], pages: [] },
        ]
      },
      undefined,
      (treeMap) => {
        const [mapInfo] = treeMap.maps
        if (mapInfo !== undefined) mapInfo.encounters = [{ id: 1, troopId: 1 }]
      },
    )
    const findings = [...refTargetMissing.check(project, { runtime: runtimeOfEngine(project.engine) })] as Finding[]
    const used = findings.find((finding) => finding.message.startsWith('troops #1:'))
    const ghost = findings.find((finding) => finding.message.startsWith('troops #2:'))
    assert.ok(used)
    assert.ok(ghost)
    assert.equal(used.severity, 'warning')
    assert.doesNotMatch(used.message, /\[unused record\]/)
    assert.equal(ghost.severity, 'info')
    assert.match(ghost.message, /\[unused record\]/)
    const strip = (message: string): string => message.replace(/^troops #\d+: /, '').replace(' [unused record]', '')
    assert.equal(strip(ghost.message), strip(used.message))
  })

  it('downgrades an out-of-range field on an unused record to info', () => {
    const project = load('unused-record-field', '2k', (database) => {
      database.items.push({ ...base<Database['items'][number]>('Item', '2k'), id: 2, name: 'Broken', type: 12 })
    })
    const broken = ([...fieldOutOfRange.check(project, { runtime: runtimeOfEngine(project.engine) })] as Finding[]).find((finding) =>
      finding.message.startsWith('items #2:'),
    )
    assert.ok(broken)
    assert.equal(broken.severity, 'info')
    assert.match(broken.message, /items #2: type is 12, not one of the editor-defined values 0\.\.10 for Item\.type \[unused record\]$/)
  })
})
