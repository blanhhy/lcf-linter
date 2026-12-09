// Boundary sweep over every scalar field of every database record.
//
// For each record type, build a project whose collection holds exactly one
// record, substitute each numeric field with boundary values, and record which
// rules react. Fields that never make a rule react are candidate blind spots:
// either the value is harmless (fine) or no rule covers a documented range.
//
// Usage: node scripts/matrix-database.mjs   (run `npm run build` first)

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defaultRecord } from 'rpgrt'
import { runRules } from '../dist/src/rules/index.js'

const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, '..', 'testbed', 'out', 'matrix')

const VALUES = [-100000, -1, 0, 1, 2, 9999, 10000, 99999, 100000, 6600]

// Database array collections and the rpgrt record used to build a member.
// Multi-record types use ids 1..3 so reference rules have targets to point at.
const COLLECTIONS = {
  actors: 'Actor',
  classes: 'Class',
  skills: 'Skill',
  items: 'Item',
  weapons: 'Item',
  armors: 'Item',
  enemies: 'Enemy',
  troops: 'Troop',
  terrains: 'Terrain',
  attributes: 'Attribute',
  states: 'State',
  animations: 'Animation',
  chipsets: 'Chipset',
  commonevents: 'CommonEvent',
  switches: 'Switch',
  variables: 'Variable',
}

function makeProject(engine) {
  const database = defaultRecord('Database', engine)
  database.system.ldbId = engine === '2k' ? 2000 : 2003
  database.actors = [{ ...defaultRecord('Actor', engine), id: 1, name: 'Hero' }]
  database.items = [{ ...defaultRecord('Item', engine), id: 1, name: 'Potion' }]
  database.switches = [{ ...defaultRecord('Switch', engine), id: 1, name: 'Start' }]
  database.variables = [{ ...defaultRecord('Variable', engine), id: 1, name: 'Var' }]
  database.skills = [{ ...defaultRecord('Skill', engine), id: 1, name: 'Heal' }]
  database.enemies = [{ ...defaultRecord('Enemy', engine), id: 1, name: 'Slime' }]
  database.troops = []
  database.commonevents = []
  database.states = [{ ...defaultRecord('State', engine), id: 1, name: 'Poison' }]
  database.attributes = [{ ...defaultRecord('Attribute', engine), id: 1, name: 'Fire' }]
  database.terrains = [{ ...defaultRecord('Terrain', engine), id: 1, name: 'Grass' }]
  database.animations = [{ ...defaultRecord('Animation', engine), id: 1, name: 'Hit' }]
  database.chipsets = [{ ...defaultRecord('Chipset', engine), id: 1, name: 'Chip' }]
  if (engine === '2k3') {
    database.classes = [{ ...defaultRecord('Class', engine), id: 1, name: 'Knight' }]
    database.battleranimations = [{ ...defaultRecord('BattlerAnimation', engine), id: 1, name: 'Hero' }]
  }

  const map = defaultRecord('MapUnit', engine)
  map.chipsetId = 1
  map.width = 20
  map.height = 15
  map.lowerLayer = new Array(300).fill(0)
  map.upperLayer = new Array(300).fill(0)
  map.events = []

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

const scalarFields = (record) =>
  Object.entries(record)
    .filter(([key, value]) => typeof value === 'number' && !key.startsWith('_'))
    .map(([key]) => key)

const rows = []
const crashes = []

for (const engine of ['2k', '2k3']) {
  const profile = engine === '2k' ? 'rpg_rt_2k' : 'rpg_rt_2k3'
  const baseProject = makeProject(engine)
  const base = new Set(runRules(baseProject, profile).map((diagnostic) => diagnostic.ruleId))

  for (const [collection, recordName] of Object.entries(COLLECTIONS)) {
    const record = defaultRecord(recordName, engine)
    if (Array.isArray(baseProject.database[collection]) && baseProject.database[collection].length === 0) continue
    const fields = new Set(scalarFields(record))
    const arrayFields = Object.entries(record).filter(([key, value]) => Array.isArray(value) && !key.startsWith('_') && value.length > 0)

    const cases = []
    for (const field of fields) {
      for (const value of VALUES) cases.push({ field, kind: 'scalar', value, mutate: (instance) => { instance[field] = value } })
    }
    for (const [field, array] of arrayFields) {
      const element = array[0]
      const indices = [...new Set([0, 1, array.length - 1])].filter((index) => index < array.length)
      const candidates = typeof element === 'boolean' ? [true, false] : [-1, 0, 1, 2, 3, 9999, 10000]
      for (const index of indices) {
        for (const candidate of candidates) {
          cases.push({
            field,
            kind: `array[${index}]`,
            value: candidate,
            mutate: (instance) => {
              instance[field] = array.map((item, position) => (position === index ? candidate : item))
            },
          })
        }
      }
      cases.push({ field, kind: 'length', value: 'empty', mutate: (instance) => { instance[field] = [] } })
      if (array.length > 1) {
        cases.push({ field, kind: 'length', value: 'short', mutate: (instance) => { instance[field] = array.slice(0, -1) } })
      }
      cases.push({ field, kind: 'length', value: 'extended', mutate: (instance) => { instance[field] = [...array, element] } })
    }

    for (const testCase of cases) {
      {
        const project = makeProject(engine)
        const prototype = defaultRecord(recordName, engine)
        const instance = { ...prototype, id: 1 }
        if (collection === 'troops') instance.members = []
        if (collection === 'commonevents') instance.eventCommands = []
        testCase.mutate(instance)
        project.database[collection] = [instance]
        try {
          const diagnostics = runRules(project, profile)
          const rules = diagnostics.map((diagnostic) => diagnostic.ruleId).filter((rule) => !base.has(rule))
          if (rules.length > 0) {
            rows.push({
              engine,
              collection,
              record: recordName,
              field: testCase.field,
              kind: testCase.kind,
              value: testCase.value,
              rules: [...new Set(rules)].join(';'),
            })
          }
        } catch (error) {
          crashes.push({ engine, collection, record: recordName, field: testCase.field, kind: testCase.kind, value: testCase.value, error: String(error?.stack ?? error) })
        }
      }
    }
  }
}

mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, 'database-matrix.json'), JSON.stringify({ rows, crashes }, null, 2))

const byField = new Map()
for (const row of rows) {
  const key = `${row.engine}:${row.collection}.${row.field}`
  const set = byField.get(key) ?? new Set()
  set.add(row.rules)
  byField.set(key, set)
}

const lines = ['# Database field boundary matrix', '', 'Generated by scripts/matrix-database.mjs.', '', `Values: ${VALUES.join(', ')}`, '', '## Crashes', '']
lines.push(crashes.length === 0 ? 'None.' : crashes.map((c) => `- ${c.engine} ${c.collection}.${c.field} = ${c.value}: ${c.error.split('\n')[0]}`).join('\n'))
lines.push('', '## Fields with at least one rule reaction', '', '| engine | field | rules |', '| --- | --- | --- |')
for (const [key, rules] of [...byField].sort((a, b) => a[0].localeCompare(b[0]))) {
  const [engine, field] = key.split(':')
  lines.push(`| ${engine} | ${field} | ${[...rules].join('<br>')} |`)
}
lines.push('')
writeFileSync(join(outDir, 'database-matrix.md'), `${lines.join('\n')}\n`)

console.log(`fields with coverage: ${byField.size}`)
console.log(`crashes: ${crashes.length}`)
console.log(`report: ${join(outDir, 'database-matrix.md')}`)
