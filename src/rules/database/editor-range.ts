import type { Finding, Rule } from '../types.js'

interface EditorRange {
  readonly min: number
  readonly max: number
}

const ENEMY_RANGES: Readonly<Record<string, EditorRange>> = {
  // maxHp is left to database/hp-zero-monster, which knows why 0 kills the enemy.
  maxSp: { min: 0, max: 9999 },
  attack: { min: 1, max: 999 },
  defense: { min: 1, max: 999 },
  spirit: { min: 1, max: 999 },
  agility: { min: 1, max: 999 },
  dropProb: { min: 0, max: 100 },
}

const ITEM_RANGES: Readonly<Record<string, EditorRange>> = {
  price: { min: 0, max: 999999 },
  spCost: { min: 0, max: 999 },
  hit: { min: 0, max: 100 },
  criticalHit: { min: 0, max: 100 },
  stateChance: { min: 0, max: 100 },
}

const SKILL_RANGES: Readonly<Record<string, EditorRange>> = {
  spCost: { min: 0, max: 999 },
  power: { min: 0, max: 999 },
  hit: { min: 0, max: 100 },
  physicalRate: { min: 0, max: 10 },
  magicalRate: { min: 0, max: 10 },
  variance: { min: 0, max: 10 },
}

const STATE_RANGES: Readonly<Record<string, EditorRange>> = {
  priority: { min: 1, max: 100 },
  holdTurn: { min: 0, max: 999 },
  autoReleaseProb: { min: 0, max: 100 },
  releaseByDamage: { min: 0, max: 100 },
  aRate: { min: 0, max: 100 },
  bRate: { min: 0, max: 100 },
  cRate: { min: 0, max: 100 },
  dRate: { min: 0, max: 100 },
  eRate: { min: 0, max: 100 },
}

const ACTOR_RANGES: Readonly<Record<string, EditorRange>> = {
  initialLevel: { min: 1, max: 99 },
  finalLevel: { min: 1, max: 99 },
}

const ENCOUNTER_RATE_RANGE: EditorRange = { min: 0, max: 500 }

function outside(value: number, range: EditorRange): boolean {
  return value < range.min || value > range.max
}

/**
 * Values the editor input field or slider cannot produce. Every limit comes
 * from the sentence that describes the field on the 2003 manual page cited in
 * the message; the runtime stores and uses whatever number the file carries.
 */
export const databaseEditorRange: Rule = {
  id: 'database/editor-range',
  defaultSeverity: 'hint',
  check: (project) => {
    const database = project.database
    if (database === undefined) return []
    const findings: Finding[] = []

    const report = (
      collection: string,
      record: { id: number; name: string },
      values: Readonly<Record<string, number>>,
      ranges: Readonly<Record<string, EditorRange>>,
    ) => {
      for (const [field, value] of Object.entries(values)) {
        const range = ranges[field]
        if (range === undefined || !outside(value, range)) continue
        findings.push({
          message: `${collection} #${record.id} "${record.name}": ${field} is ${value}, outside the editor range ${range.min}..${range.max}; the runtime stores and uses it as it is, but the editor cannot produce it`,
          location: { file: 'RPG_RT.ldb' },
        })
      }
    }

    for (const enemy of database.enemies) {
      report(
        'Enemies',
        enemy,
        {
          maxSp: enemy.maxSp,
          attack: enemy.attack,
          defense: enemy.defense,
          spirit: enemy.spirit,
          agility: enemy.agility,
          dropProb: enemy.dropProb,
        },
        ENEMY_RANGES,
      )
    }

    for (const item of database.items) {
      report(
        'Items',
        item,
        {
          price: item.price,
          spCost: item.spCost,
          hit: item.hit,
          criticalHit: item.criticalHit,
          stateChance: item.stateChance,
        },
        ITEM_RANGES,
      )
    }

    for (const skill of database.skills) {
      report(
        'Skills',
        skill,
        {
          spCost: skill.spCost,
          power: skill.power,
          hit: skill.hit,
          physicalRate: skill.physicalRate,
          magicalRate: skill.magicalRate,
          variance: skill.variance,
        },
        SKILL_RANGES,
      )
    }

    for (const state of database.states) {
      report(
        'States',
        state,
        {
          priority: state.priority,
          holdTurn: state.holdTurn,
          autoReleaseProb: state.autoReleaseProb,
          releaseByDamage: state.releaseByDamage,
          aRate: state.aRate,
          bRate: state.bRate,
          cRate: state.cRate,
          dRate: state.dRate,
          eRate: state.eRate,
        },
        STATE_RANGES,
      )
    }

    for (const terrain of database.terrains) {
      report('Terrain', terrain, { encounterRate: terrain.encounterRate }, { encounterRate: ENCOUNTER_RATE_RANGE })
    }

    for (const troop of database.troops) {
      // dtroops.htm: "The maximum number of enemy characters that can be placed in a troop is 8."
      if (troop.members.length <= 8) continue
      findings.push({
        message: `Troops #${troop.id} "${troop.name}": has ${troop.members.length} members, over the editor limit of 8; the runtime places them all`,
        location: { file: 'RPG_RT.ldb' },
      })
    }

    for (const actor of database.actors) {
      report('Actors', actor, { initialLevel: actor.initialLevel, finalLevel: actor.finalLevel }, ACTOR_RANGES)
    }

    return findings
  },
}
