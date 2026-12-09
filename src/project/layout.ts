// RPG_RT.ldb has two layouts. A 2003 file stores records and fields a 2000 file
// does not have (classes, battler graphics, the 2k3 battle system, ...). The
// decoder fills every field it did not read with the field's default, so a 2000
// file arrives looking as if it had a class id of 0, a battler animation of #1
// and an empty 2k3 battle command table. That fabricated data is a property of
// the file, not of the game, so it is cleared here, once, at load time: every
// later stage sees one shape and never has to ask which engine wrote the file.
//
// Sources: rpgrt's field descriptors (is2k3Only), i.e. the liblcf schema the
// decoder is generated from; liblcf's reader skips these chunks for 2000 files.
import type { Database } from 'rpgrt'
import type { Engine } from '../model/project.js'

type Holder = Record<string, unknown>

/** Fields the 2003 layout adds to each record. Names follow the decoded shape. */
const FIELDS_ADDED_IN_2003: Readonly<Record<string, readonly string[]>> = {
  actors: ['classId', 'battleX', 'battleY', 'battlerAnimation', 'battleCommands'],
  skills: ['spType', 'spPercent', 'reverseStateEffect', 'battlerAnimation', 'battlerAnimationData'],
  items: ['cursed', 'weaponAnimation', 'animationData', 'useSkill', 'classSet'],
  states: ['affectType', 'avoidAttacks', 'reflectMagic', 'cursed', 'battlerAnimationId'],
  troops: ['autoAlignment', 'appearRandomly'],
  terrains: [
    'footstep',
    'onDamageSe',
    'backgroundType',
    'backgroundAName',
    'backgroundAScrollh',
    'backgroundAScrollv',
    'backgroundAScrollhSpeed',
    'backgroundAScrollvSpeed',
    'backgroundB',
    'backgroundBName',
    'backgroundBScrollh',
    'backgroundBScrollv',
    'backgroundBScrollhSpeed',
    'backgroundBScrollvSpeed',
    'specialFlags',
    'specialBackParty',
    'specialBackEnemies',
    'specialLateralParty',
    'specialLateralEnemies',
    'gridLocation',
    'gridTopY',
    'gridElongation',
    'gridInclination',
  ],
  system: [
    'system2Name',
    'menuCommands',
    'equipmentSetting',
    'battletestAltTerrain',
    'showFrame',
    'frameName',
    'invertAnimations',
    'showTitle',
  ],
  eventPageConditions: ['timer2Sec', 'compareOperator'],
  troopPageConditions: ['turnEnemyId', 'turnEnemyA', 'turnEnemyB', 'turnActorId', 'turnActorA', 'turnActorB', 'commandActorId', 'commandId'],
  terms: [
    'battleStart',
    'miss',
    'status',
    'row',
    'order',
    'waitOn',
    'waitOff',
    'easyrpgStatusSceneName',
    'easyrpgStatusSceneClass',
    'easyrpgStatusSceneTitle',
    'easyrpgStatusSceneCondition',
    'easyrpgStatusSceneFront',
    'easyrpgStatusSceneBack',
    'easyrpgOrderSceneConfirm',
    'easyrpgOrderSceneRedo',
    'easyrpgBattle2k3DoubleAttack',
    'easyrpgBattle2k3Defend',
    'easyrpgBattle2k3Observe',
    'easyrpgBattle2k3Charge',
    'easyrpgBattle2k3Selfdestruct',
    'easyrpgBattle2k3Escape',
    'easyrpgBattle2k3SpecialCombatBack',
    'easyrpgBattle2k3Skill',
    'easyrpgBattle2k3Item',
  ],
}

/** Tables that only a 2003 file carries at all. */
const TABLES_ADDED_IN_2003: readonly string[] = ['battlecommands', 'classes', 'battleranimations']

/** The value that means "this layout stores nothing here", by shape. */
function cleared(value: unknown): unknown {
  if (Array.isArray(value)) return []
  if (typeof value === 'string') return ''
  if (typeof value === 'boolean') return false
  if (typeof value === 'number') return 0
  return undefined
}

function clearFields(holder: unknown, fields: readonly string[]): void {
  if (holder === null || typeof holder !== 'object') return
  const record = holder as Holder
  for (const field of fields) {
    if (field in record) record[field] = cleared(record[field])
  }
}

function each(holder: unknown, key: string): unknown[] {
  const value = (holder as Holder)[key]
  return Array.isArray(value) ? (value as unknown[]) : []
}

/**
 * Removes every field and table the 2000 layout does not store, in place. Called
 * by the loader with the layout it resolved; no other stage needs the layout.
 */
export function normalizeDatabaseLayout(database: Database, engine: Engine): void {
  if (engine !== '2k') return
  const db = database as unknown as Holder
  for (const table of TABLES_ADDED_IN_2003) {
    if (table in db) db[table] = cleared(db[table])
  }
  for (const actor of each(db, 'actors')) clearFields(actor, FIELDS_ADDED_IN_2003.actors!)
  for (const skill of each(db, 'skills')) clearFields(skill, FIELDS_ADDED_IN_2003.skills!)
  for (const item of each(db, 'items')) clearFields(item, FIELDS_ADDED_IN_2003.items!)
  for (const state of each(db, 'states')) clearFields(state, FIELDS_ADDED_IN_2003.states!)
  for (const troop of each(db, 'troops')) {
    clearFields(troop, FIELDS_ADDED_IN_2003.troops!)
    for (const page of each(troop as Holder, 'pages') as Holder[]) {
      clearFields(page.condition, FIELDS_ADDED_IN_2003.troopPageConditions!)
    }
  }
  for (const terrain of each(db, 'terrains')) clearFields(terrain, FIELDS_ADDED_IN_2003.terrains!)
  clearFields(db.system, FIELDS_ADDED_IN_2003.system!)
  clearFields(db.terms, FIELDS_ADDED_IN_2003.terms!)
}
