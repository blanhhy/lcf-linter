// Generated from rpgmaker-lcf skill data/db-schema.json. Do not edit by hand.
// Regenerate with: node testbed/out/db/gen-db-fields.mjs
//
// One row per checked field. `structure` is the rpgrt Database property,
// `path` walks nested arrays inside the record, `values` is the closed enum
// member set and `min`/`max` an inclusive editor range. Fields flagged
// is2k3 in the schema only carry the '2k3' engine.

export type DatabaseFieldKind = 'enum' | 'range'
export type DatabaseFieldEngine = '2k' | '2k3'

export interface DatabaseFieldRow {
  readonly structure: string
  readonly path: readonly string[]
  readonly entity: string
  readonly field: string
  readonly kind: DatabaseFieldKind
  readonly enumName?: string
  readonly values?: readonly number[]
  readonly min?: number
  readonly max?: number
  readonly engines: readonly DatabaseFieldEngine[]
}

export const DATABASE_FIELDS: readonly DatabaseFieldRow[] = [
  { structure: 'actors', path: [], entity: 'Actor', field: 'finalLevel', kind: 'range', min: 1, max: 99, engines: ['2k', '2k3'] },
  { structure: 'actors', path: [], entity: 'Actor', field: 'initialLevel', kind: 'range', min: 1, max: 99, engines: ['2k', '2k3'] },
  { structure: 'animations', path: [], entity: 'Animation', field: 'position', kind: 'enum', enumName: 'Animation_Position', values: [0, 1, 2], engines: ['2k', '2k3'] },
  { structure: 'animations', path: [], entity: 'Animation', field: 'scope', kind: 'enum', enumName: 'Animation_Scope', values: [0, 1], engines: ['2k', '2k3'] },
  { structure: 'animations', path: ['timings'], entity: 'AnimationTiming', field: 'flashScope', kind: 'enum', enumName: 'AnimationTiming_FlashScope', values: [0, 1, 2], engines: ['2k', '2k3'] },
  { structure: 'animations', path: ['timings'], entity: 'AnimationTiming', field: 'screenShake', kind: 'enum', enumName: 'AnimationTiming_ScreenShake', values: [0, 1, 2], engines: ['2k', '2k3'] },
  { structure: 'attributes', path: [], entity: 'Attribute', field: 'type', kind: 'enum', enumName: 'Attribute_Type', values: [0, 1], engines: ['2k', '2k3'] },
  { structure: 'battlecommands', path: ['commands'], entity: 'BattleCommand', field: 'type', kind: 'enum', enumName: 'BattleCommand_Type', values: [0, 1, 2, 3, 4, 5, 6], engines: ['2k', '2k3'] },
  { structure: 'battlecommands', path: [], entity: 'BattleCommands', field: 'battleType', kind: 'enum', enumName: 'BattleCommands_BattleType', values: [0, 1, 2], engines: ['2k', '2k3'] },
  { structure: 'battlecommands', path: [], entity: 'BattleCommands', field: 'deathTeleportFace', kind: 'enum', enumName: 'BattleCommands_Facing', values: [0, 1, 2, 3, 4], engines: ['2k', '2k3'] },
  { structure: 'battlecommands', path: [], entity: 'BattleCommands', field: 'placement', kind: 'enum', enumName: 'BattleCommands_Placement', values: [0, 1], engines: ['2k', '2k3'] },
  { structure: 'battlecommands', path: [], entity: 'BattleCommands', field: 'row', kind: 'enum', enumName: 'BattleCommands_RowShown', values: [0, 1], engines: ['2k', '2k3'] },
  { structure: 'battlecommands', path: [], entity: 'BattleCommands', field: 'transparency', kind: 'enum', enumName: 'BattleCommands_Transparency', values: [0, 1], engines: ['2k', '2k3'] },
  { structure: 'battlecommands', path: [], entity: 'BattleCommands', field: 'windowSize', kind: 'enum', enumName: 'BattleCommands_WindowSize', values: [0, 1], engines: ['2k', '2k3'] },
  { structure: 'chipsets', path: [], entity: 'Chipset', field: 'animationType', kind: 'enum', enumName: 'Chipset_AnimType', values: [0, 1], engines: ['2k', '2k3'] },
  { structure: 'enemies', path: [], entity: 'Enemy', field: 'agility', kind: 'range', min: 1, max: 999, engines: ['2k', '2k3'] },
  { structure: 'enemies', path: [], entity: 'Enemy', field: 'attack', kind: 'range', min: 1, max: 999, engines: ['2k', '2k3'] },
  { structure: 'enemies', path: [], entity: 'Enemy', field: 'defense', kind: 'range', min: 1, max: 999, engines: ['2k', '2k3'] },
  { structure: 'enemies', path: [], entity: 'Enemy', field: 'dropProb', kind: 'range', min: 0, max: 100, engines: ['2k', '2k3'] },
  { structure: 'enemies', path: [], entity: 'Enemy', field: 'exp', kind: 'range', min: 0, max: 9999999, engines: ['2k', '2k3'] },
  { structure: 'enemies', path: [], entity: 'Enemy', field: 'gold', kind: 'range', min: 0, max: 999999, engines: ['2k', '2k3'] },
  { structure: 'enemies', path: [], entity: 'Enemy', field: 'maxSp', kind: 'range', min: 0, max: 9999, engines: ['2k', '2k3'] },
  { structure: 'enemies', path: [], entity: 'Enemy', field: 'spirit', kind: 'range', min: 1, max: 999, engines: ['2k', '2k3'] },
  { structure: 'enemies', path: ['actions'], entity: 'EnemyAction', field: 'basic', kind: 'enum', enumName: 'EnemyAction_Basic', values: [0, 1, 2, 3, 4, 5, 6, 7], engines: ['2k', '2k3'] },
  { structure: 'enemies', path: ['actions'], entity: 'EnemyAction', field: 'conditionType', kind: 'enum', enumName: 'EnemyAction_ConditionType', values: [0, 1, 2, 3, 4, 5, 6, 7], engines: ['2k', '2k3'] },
  { structure: 'enemies', path: ['actions'], entity: 'EnemyAction', field: 'kind', kind: 'enum', enumName: 'EnemyAction_Kind', values: [0, 1, 2], engines: ['2k', '2k3'] },
  { structure: 'items', path: ['animationData'], entity: 'BattlerAnimationItemSkill', field: 'afterImage', kind: 'enum', enumName: 'BattlerAnimationItemSkill_Afterimage', values: [0, 1], engines: ['2k3'] },
  { structure: 'items', path: ['animationData'], entity: 'BattlerAnimationItemSkill', field: 'movement', kind: 'enum', enumName: 'BattlerAnimationItemSkill_Movement', values: [0, 1, 2, 3], engines: ['2k3'] },
  { structure: 'items', path: ['animationData'], entity: 'BattlerAnimationItemSkill', field: 'rangedSpeed', kind: 'enum', enumName: 'BattlerAnimationItemSkill_Speed', values: [0, 1, 2], engines: ['2k3'] },
  { structure: 'items', path: ['animationData'], entity: 'BattlerAnimationItemSkill', field: 'type', kind: 'enum', enumName: 'BattlerAnimationItemSkill_AnimType', values: [0, 1], engines: ['2k3'] },
  { structure: 'items', path: [], entity: 'Item', field: 'agiPoints1', kind: 'range', min: -500, max: 500, engines: ['2k', '2k3'] },
  { structure: 'items', path: [], entity: 'Item', field: 'atkPoints1', kind: 'range', min: -500, max: 500, engines: ['2k', '2k3'] },
  { structure: 'items', path: [], entity: 'Item', field: 'defPoints1', kind: 'range', min: -500, max: 500, engines: ['2k', '2k3'] },
  { structure: 'items', path: [], entity: 'Item', field: 'hit', kind: 'range', min: 0, max: 100, engines: ['2k', '2k3'] },
  { structure: 'items', path: [], entity: 'Item', field: 'price', kind: 'range', min: 0, max: 999999, engines: ['2k', '2k3'] },
  { structure: 'items', path: [], entity: 'Item', field: 'rangedTarget', kind: 'enum', enumName: 'Item_Target', values: [0, 1, 2, 3], engines: ['2k', '2k3'] },
  { structure: 'items', path: [], entity: 'Item', field: 'rangedTrajectory', kind: 'enum', enumName: 'Item_Trajectory', values: [0, 1], engines: ['2k', '2k3'] },
  { structure: 'items', path: [], entity: 'Item', field: 'spCost', kind: 'range', min: 0, max: 999, engines: ['2k', '2k3'] },
  { structure: 'items', path: [], entity: 'Item', field: 'spiPoints1', kind: 'range', min: -500, max: 500, engines: ['2k', '2k3'] },
  { structure: 'items', path: [], entity: 'Item', field: 'stateChance', kind: 'range', min: 0, max: 100, engines: ['2k', '2k3'] },
  { structure: 'items', path: [], entity: 'Item', field: 'type', kind: 'enum', enumName: 'Item_Type', values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], engines: ['2k', '2k3'] },
  { structure: 'skills', path: ['battlerAnimationData'], entity: 'BattlerAnimationItemSkill', field: 'afterImage', kind: 'enum', enumName: 'BattlerAnimationItemSkill_Afterimage', values: [0, 1], engines: ['2k3'] },
  { structure: 'skills', path: ['battlerAnimationData'], entity: 'BattlerAnimationItemSkill', field: 'movement', kind: 'enum', enumName: 'BattlerAnimationItemSkill_Movement', values: [0, 1, 2, 3], engines: ['2k3'] },
  { structure: 'skills', path: ['battlerAnimationData'], entity: 'BattlerAnimationItemSkill', field: 'rangedSpeed', kind: 'enum', enumName: 'BattlerAnimationItemSkill_Speed', values: [0, 1, 2], engines: ['2k3'] },
  { structure: 'skills', path: ['battlerAnimationData'], entity: 'BattlerAnimationItemSkill', field: 'type', kind: 'enum', enumName: 'BattlerAnimationItemSkill_AnimType', values: [0, 1], engines: ['2k3'] },
  { structure: 'skills', path: [], entity: 'Skill', field: 'hit', kind: 'range', min: 0, max: 100, engines: ['2k', '2k3'] },
  { structure: 'skills', path: [], entity: 'Skill', field: 'magicalRate', kind: 'range', min: 0, max: 10, engines: ['2k', '2k3'] },
  { structure: 'skills', path: [], entity: 'Skill', field: 'physicalRate', kind: 'range', min: 0, max: 10, engines: ['2k', '2k3'] },
  { structure: 'skills', path: [], entity: 'Skill', field: 'power', kind: 'range', min: 0, max: 999, engines: ['2k', '2k3'] },
  { structure: 'skills', path: [], entity: 'Skill', field: 'scope', kind: 'enum', enumName: 'Skill_Scope', values: [0, 1, 2, 3, 4], engines: ['2k', '2k3'] },
  { structure: 'skills', path: [], entity: 'Skill', field: 'spCost', kind: 'range', min: 0, max: 999, engines: ['2k', '2k3'] },
  { structure: 'skills', path: [], entity: 'Skill', field: 'spType', kind: 'enum', enumName: 'Skill_SpType', values: [0, 1], engines: ['2k3'] },
  { structure: 'skills', path: [], entity: 'Skill', field: 'variance', kind: 'range', min: 0, max: 10, engines: ['2k', '2k3'] },
  { structure: 'states', path: [], entity: 'State', field: 'affectType', kind: 'enum', enumName: 'State_AffectType', values: [0, 1, 2], engines: ['2k3'] },
  { structure: 'states', path: [], entity: 'State', field: 'autoReleaseProb', kind: 'range', min: 0, max: 100, engines: ['2k', '2k3'] },
  { structure: 'states', path: [], entity: 'State', field: 'holdTurn', kind: 'range', min: 0, max: 999, engines: ['2k', '2k3'] },
  { structure: 'states', path: [], entity: 'State', field: 'hpChangeMax', kind: 'range', min: 0, max: 100, engines: ['2k', '2k3'] },
  { structure: 'states', path: [], entity: 'State', field: 'hpChangeType', kind: 'enum', enumName: 'State_ChangeType', values: [0, 1, 2], engines: ['2k', '2k3'] },
  { structure: 'states', path: [], entity: 'State', field: 'hpChangeVal', kind: 'range', min: 0, max: 999, engines: ['2k', '2k3'] },
  { structure: 'states', path: [], entity: 'State', field: 'priority', kind: 'range', min: 1, max: 100, engines: ['2k', '2k3'] },
  { structure: 'states', path: [], entity: 'State', field: 'releaseByDamage', kind: 'range', min: 0, max: 100, engines: ['2k', '2k3'] },
  { structure: 'states', path: [], entity: 'State', field: 'restriction', kind: 'enum', enumName: 'State_Restriction', values: [0, 1, 2, 3], engines: ['2k', '2k3'] },
  { structure: 'states', path: [], entity: 'State', field: 'spChangeMax', kind: 'range', min: 0, max: 100, engines: ['2k', '2k3'] },
  { structure: 'states', path: [], entity: 'State', field: 'spChangeType', kind: 'enum', enumName: 'State_ChangeType', values: [0, 1, 2], engines: ['2k', '2k3'] },
  { structure: 'states', path: [], entity: 'State', field: 'spChangeVal', kind: 'range', min: 0, max: 999, engines: ['2k', '2k3'] },
  { structure: 'states', path: [], entity: 'State', field: 'type', kind: 'enum', enumName: 'State_Persistence', values: [0, 1], engines: ['2k', '2k3'] },
  { structure: 'system', path: [], entity: 'System', field: 'battleEndFadein', kind: 'enum', enumName: 'System_FadeIn', values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], engines: ['2k', '2k3'] },
  { structure: 'system', path: [], entity: 'System', field: 'battleEndFadeout', kind: 'enum', enumName: 'System_FadeOut', values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], engines: ['2k', '2k3'] },
  { structure: 'system', path: [], entity: 'System', field: 'battleStartFadein', kind: 'enum', enumName: 'System_FadeIn', values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], engines: ['2k', '2k3'] },
  { structure: 'system', path: [], entity: 'System', field: 'battleStartFadeout', kind: 'enum', enumName: 'System_FadeOut', values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], engines: ['2k', '2k3'] },
  { structure: 'system', path: [], entity: 'System', field: 'battletestCondition', kind: 'enum', enumName: 'System_BattleCondition', values: [0, 1, 2, 3, 4], engines: ['2k', '2k3'] },
  { structure: 'system', path: [], entity: 'System', field: 'battletestFormation', kind: 'enum', enumName: 'System_BattleFormation', values: [0, 1, 2], engines: ['2k', '2k3'] },
  { structure: 'system', path: [], entity: 'System', field: 'equipmentSetting', kind: 'enum', enumName: 'System_EquipmentSetting', values: [0, 1], engines: ['2k3'] },
  { structure: 'system', path: [], entity: 'System', field: 'fontId', kind: 'enum', enumName: 'System_Font', values: [0, 1], engines: ['2k', '2k3'] },
  { structure: 'system', path: [], entity: 'System', field: 'messageStretch', kind: 'enum', enumName: 'System_Stretch', values: [0, 1, 2], engines: ['2k', '2k3'] },
  { structure: 'system', path: [], entity: 'System', field: 'transitionIn', kind: 'enum', enumName: 'System_FadeIn', values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], engines: ['2k', '2k3'] },
  { structure: 'system', path: [], entity: 'System', field: 'transitionOut', kind: 'enum', enumName: 'System_FadeOut', values: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], engines: ['2k', '2k3'] },
  { structure: 'terrains', path: [], entity: 'Terrain', field: 'backgroundType', kind: 'enum', enumName: 'Terrain_BGAssociation', values: [0, 1], engines: ['2k3'] },
  { structure: 'terrains', path: [], entity: 'Terrain', field: 'bushDepth', kind: 'enum', enumName: 'Terrain_BushDepth', values: [0, 1, 2, 3], engines: ['2k', '2k3'] },
  { structure: 'battleranimations', path: [], entity: 'BattlerAnimation', field: 'speed', kind: 'enum', enumName: 'BattlerAnimation_Speed', values: [8, 14, 20], engines: ['2k3'] },
  { structure: 'battleranimations', path: ['poses'], entity: 'BattlerAnimationPose', field: 'animationType', kind: 'enum', enumName: 'BattlerAnimationPose_AnimType', values: [0, 1], engines: ['2k3'] },
]
