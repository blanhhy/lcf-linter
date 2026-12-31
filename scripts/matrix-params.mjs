// Exhaustive parameter-space sweep over every known command code.
//
// For each command code and each parameter slot, substitute one value at a time
// (and a short-parameter variant) in a map event, a common event and a troop
// page, run every rule, and record which rules react. This finds (a) rules that
// crash on unusual parameters and (b) slots no rule looks at, without needing a
// hand-picked fixture per case.
//
// Values come from three sources: a fixed list of boundary ids, uniform vectors
// (every slot the same value) that reach compound conditions such as "call
// event, type 1, event 10005", and seeded random vectors. The seed is printed
// and stored in the JSON so a run can be reproduced with MATRIX_SEED=<n>.
//
// Usage: node scripts/matrix-params.mjs [--json]   (run `npm run build` first)

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defaultRecord } from 'rpgrt'
import {
  COMMAND_SIGNATURES,
  EASYRPG_EXTENSION_CODES,
  MANIACS_ONLY_CODES,
} from '../dist/src/data/command-signatures/index.js'
import { runRules } from '../dist/src/rules/index.js'

const here = dirname(fileURLToPath(import.meta.url))
const outDir = join(here, '..', 'testbed', 'out', 'matrix')

// Generic probe values: small ids, a plausible map-event id (100), a huge id,
// a negative one, and bit patterns that switch nibble-based modes on.
// Character ids 10001-10005 (player, boat, ship, airship, this event; EasyRPG
// game_character.h:897-903) are not map events, so rules that resolve event ids
// must treat them separately; they are probed as their own group.
const CHARACTER_IDS = [10001, 10002, 10003, 10004, 10005]
const VALUES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 20, 100, 1000, -1, 0x10, 0x100, ...CHARACTER_IDS]
// Uniform vectors reach conditions that need several slots at once, e.g. 12330
// with parameters[0] = 1 (map event) and parameters[1] = 10005 (ThisEvent).
const UNIFORM = [0, 1, 2, 6, 10005, -1]
// Pairwise vectors over the semantic values that select a mode or a special
// character; random vectors almost never hit e.g. p4=6 together with p5=10005.
const PAIRWISE = [0, 1, 2, 6, 10005]
const RANDOM_VECTORS = 200
const SEED = Number(process.env.MATRIX_SEED ?? 20261209)
const MAX_SLOTS = 8

/** mulberry32: small, fast, deterministic. */
function mulberry32(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Parameter-shaped integer with the ranges that matter to these commands:
 * small ids and mode nibbles, map/event ids, the reserved character ids, huge
 * values, negatives and full 32-bit noise.
 */
function randomValue(rand) {
  const pick = rand()
  if (pick < 0.3) return Math.floor(rand() * 16)
  if (pick < 0.5) return Math.floor(rand() * 200)
  if (pick < 0.65) return Math.floor(rand() * 10000)
  if (pick < 0.75) return 10000 + Math.floor(rand() * 12)
  if (pick < 0.82) return Math.floor(rand() * 1000000)
  if (pick < 0.88) return -1 - Math.floor(rand() * 1000)
  if (pick < 0.94) return (Math.floor(rand() * 16) << (4 * (1 + Math.floor(rand() * 6)))) >>> 0
  return Math.floor(rand() * 0x100000000) - 0x80000000
}

function makeProject(engine, context) {
  const database = defaultRecord('Database', engine)
  database.system.ldbId = engine === '2k' ? 2000 : 2003
  database.actors = [{ ...defaultRecord('Actor', engine), id: 1, name: 'Hero' }]
  database.items = [{ ...defaultRecord('Item', engine), id: 1, name: 'Potion' }]
  database.switches = [{ ...defaultRecord('Switch', engine), id: 1, name: 'Start' }]

  const map = defaultRecord('MapUnit', engine)
  map.chipsetId = 1
  map.width = 20
  map.height = 15
  map.lowerLayer = new Array(300).fill(0)
  map.upperLayer = new Array(300).fill(0)
  map.events = [
    {
      ...defaultRecord('Event', engine),
      id: 1,
      name: 'guard',
      x: 3,
      y: 4,
      pages: [{ ...defaultRecord('EventPage', engine), id: 1, eventCommands: [] }],
    },
  ]

  database.commonevents = [
    {
      ...defaultRecord('CommonEvent', engine),
      id: 1,
      name: 'shared',
      trigger: 0,
      switchFlag: false,
      switchId: 1,
      eventCommands: [],
    },
  ]
  database.troops = [
    {
      ...defaultRecord('Troop', engine),
      id: 1,
      name: 'Slimes',
      members: [1, 2, 3].map((id) => ({ ...defaultRecord('TroopMember', engine), id, enemyId: id, x: 10, y: 10, invisible: false })),
      pages: [{ ...defaultRecord('TroopPage', engine), id: 1, eventCommands: [] }],
    },
  ]

  const mapCommands = map.events[0].pages[0].eventCommands
  const commonCommands = database.commonevents[0].eventCommands
  const troopCommands = database.troops[0].pages[0].eventCommands

  const project = {
    directory: '<memory>',
    engine,
    encoding: 'cp932',
    database,
    maps: [{ fileName: 'Map0001.lmu', mapId: 1, unit: map }],
    saves: [],
    loadFailures: [],
  }
  const target = context === 'map' ? mapCommands : context === 'common' ? commonCommands : troopCommands
  return { project, target }
}

const CODES = [...COMMAND_SIGNATURES.values()]
  .filter((signature) => !MANIACS_ONLY_CODES.has(signature.code) && !EASYRPG_EXTENSION_CODES.has(signature.code))
  .sort((a, b) => a.code - b.code)
const rows = []
const crashes = []
const coverage = new Map() // key `${context}:${code}:${slot}` -> Set(ruleId)
const rand = mulberry32(SEED)

const contexts = ['map', 'common', 'troop']
for (const engine of ['2k', '2k3']) {
  const profile = engine === '2k' ? 'rpg_rt_2k' : 'rpg_rt_2k3'
  const sources = Object.fromEntries(contexts.map((context) => [context, makeProject(engine, context)]))

  for (const layout of CODES) {
    // Scan every slot: minParams is the minimum the command needs, not the
    // number it reads, and is null for ten version-split commands (10710, 11110,
    // 11120, ...), which would otherwise be probed in slot 0 only.
    const slotCount = MAX_SLOTS
    for (const context of contexts) {
      const { project, target } = sources[context]
      target.length = 0
      const baseline = new Set(runRules(project, profile).map((diagnostic) => diagnostic.ruleId))
      const variants = []

      // One slot at a time, the rest zero.
      for (let slot = 0; slot < slotCount; slot += 1) {
        for (const value of VALUES) {
          const parameters = new Array(slotCount).fill(0)
          parameters[slot] = value
          variants.push({ label: `p${slot}=${value}`, parameters })
        }
        variants.push({ label: 'missing', parameters: new Array(slot).fill(0) })
      }
      // Every slot the same value, to reach compound conditions.
      for (const value of UNIFORM) {
        variants.push({ label: `all=${value}`, parameters: new Array(slotCount).fill(value) })
      }
      // Every pair of slots over the semantic values.
      for (let first = 0; first < slotCount; first += 1) {
        for (let second = first + 1; second < slotCount; second += 1) {
          for (const firstValue of PAIRWISE) {
            for (const secondValue of PAIRWISE) {
              const parameters = new Array(slotCount).fill(0)
              parameters[first] = firstValue
              parameters[second] = secondValue
              variants.push({ label: `p${first}=${firstValue},p${second}=${secondValue}`, parameters })
            }
          }
        }
      }
      // Seeded random vectors over every slot.
      for (let index = 0; index < RANDOM_VECTORS; index += 1) {
        const parameters = Array.from({ length: slotCount }, () => randomValue(rand))
        variants.push({ label: `random#${index}`, parameters })
      }

      for (const variant of variants) {
        target.length = 0
        target.push({ code: layout.code, indent: 0, string: 'text', parameters: variant.parameters })
        try {
          const diagnostics = runRules(project, profile)
          const rules = diagnostics.map((diagnostic) => diagnostic.ruleId).filter((rule) => !baseline.has(rule))
          if (rules.length > 0) {
            for (const rule of rules) {
              const key = `${engine}:${context}:${layout.code}`
              const seen = coverage.get(key) ?? new Set()
              seen.add(rule)
              coverage.set(key, seen)
            }
            rows.push({ engine, context, code: layout.code, name: layout.name, value: variant.label, parameters: variant.parameters, rules: rules.join(';') })
          }
        } catch (error) {
          crashes.push({ engine, context, code: layout.code, name: layout.name, value: variant.label, parameters: variant.parameters, error: String(error?.stack ?? error) })
        }
      }
    }
  }
}

mkdirSync(outDir, { recursive: true })
writeFileSync(join(outDir, 'param-matrix.json'), JSON.stringify({ seed: SEED, rows, crashes, coverage: [...coverage].map(([key, rules]) => ({ key, rules: [...rules] })) }, null, 2))

const lines = []
lines.push('# Command parameter matrix')
lines.push('')
lines.push(`Generated by scripts/matrix-params.mjs for ${CODES.length} command codes; ${VALUES.length} boundary values per slot, ${UNIFORM.length} uniform vectors and ${RANDOM_VECTORS} random vectors (seed ${SEED}), plus short-parameter variants.`)
lines.push('')
lines.push('## Crashes')
lines.push('')
if (crashes.length === 0) {
  lines.push('None.')
} else {
  for (const crash of crashes) {
    lines.push(`- ${crash.engine} ${crash.context} ${crash.code} ${crash.name} ${crash.value} [${crash.parameters.join(', ')}]: ${crash.error.split('\n')[0]}`)
  }
}
lines.push('')
lines.push('## Codes with at least one rule reaction')
lines.push('')
lines.push('| engine | context | code | name | rules |')
lines.push('| --- | --- | --- | --- | --- |')
for (const row of [...coverage].sort((a, b) => a[0].localeCompare(b[0]))) {
  const [engine, context, code] = row[0].split(':')
  const layout = CODES.find((candidate) => String(candidate.code) === code)
  lines.push(`| ${engine} | ${context} | ${code} | ${layout?.name ?? ''} | ${[...row[1]].join('<br>')} |`)
}
lines.push('')
const silentCodes = CODES.filter((layout) => ![...coverage.keys()].some((key) => key.split(':')[2] === String(layout.code)))
lines.push(`## Codes with no reaction in any slot (${silentCodes.length}/${CODES.length})`)
lines.push('')
lines.push(silentCodes.map((layout) => `${layout.code} ${layout.name}`).join(', '))
writeFileSync(join(outDir, 'param-matrix.md'), `${lines.join('\n')}\n`)

console.log(`codes: ${CODES.length}`)
console.log(`reactions: ${rows.length}`)
console.log(`crashes: ${crashes.length}`)
console.log(`codes with coverage: ${CODES.length - silentCodes.length}`)
console.log(`report: ${join(outDir, 'param-matrix.md')}`)
