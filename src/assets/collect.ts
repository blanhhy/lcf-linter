import type { Location } from '../diagnostics/diagnostic.js'
import { COMMAND_SIGNATURES } from '../data/command-signatures/index.js'
import type { Project } from '../model/project.js'
import { forEachBattleCommand, forEachCommand, type CommandSite } from '../rules/commands/walk.js'
import type { AssetKind } from './kinds.js'

/** One stored reference to an asset: a database field, a map field or a command string. */
export interface AssetReference {
  kind: AssetKind
  /** Basename as stored in the file, without an extension. */
  name: string
  /** Where the reference is written; drives the message and the dead-content cap. */
  location: Location
  /** Human description of the field, e.g. `actor #3 faceName`. */
  where: string
}

/**
 * Commands whose `EventCommand.string` is an asset basename. MovePicture (11120)
 * is absent on purpose: the editor never writes a filename there, so a leftover
 * string is not a reference.
 */
const COMMAND_ASSETS: ReadonlyMap<number, AssetKind> = new Map([
  [10130, 'FaceSet'], // ChangeFaceGraphic
  [10630, 'CharSet'], // ChangeSpriteAssociation
  [10640, 'FaceSet'], // ChangeActorFace
  [10650, 'CharSet'], // ChangeVehicleGraphic
  [10660, 'Music'], // ChangeSystemBGM
  [10670, 'Sound'], // ChangeSystemSFX
  [10680, 'System'], // ChangeSystemGraphics
  [11510, 'Music'], // PlayBGM
  [11550, 'Sound'], // PlaySound
  [11560, 'Movie'], // PlayMovie
  [11720, 'Panorama'], // ChangePBG
  [13210, 'Backdrop'], // ChangeBattleBack
  [11110, 'Picture'], // ShowPicture
])

/** 10710 uses its string only when the battle background is a fixed picture. */
function enemyEncounterAsset(site: CommandSite): AssetReference | undefined {
  if (site.command.parameters[2] !== 1) return undefined
  if (!namesAnAsset(site.command.string)) return undefined
  return {
    kind: 'Backdrop',
    name: site.command.string,
    location: site.location,
    where: `command ${site.command.code} EnemyEncounter battle background`,
  }
}

function showPictureAsset(site: CommandSite): AssetReference | undefined {
  const parameters = site.command.parameters
  // Maniacs can take the name from a variable; the stored string is a template.
  if (parameters.length > 17 && ((parameters[17] ?? 0) & 4) !== 0) return undefined
  // PicPointerPatch replaces parts of the name with variable contents.
  if (parameters.length > 19 && (parameters[19] ?? 0) !== 0) return undefined
  if (!namesAnAsset(site.command.string)) return undefined
  return {
    kind: 'Picture',
    name: site.command.string,
    location: site.location,
    where: `command ${site.command.code} ShowPicture`,
  }
}

function commandReference(site: CommandSite): AssetReference | undefined {
  if (site.command.code === 10710) return enemyEncounterAsset(site)
  if (site.command.code === 11110) return showPictureAsset(site)
  const kind = COMMAND_ASSETS.get(site.command.code)
  if (kind === undefined || !namesAnAsset(site.command.string)) return undefined
  const name = COMMAND_SIGNATURES.get(site.command.code)?.name ?? ''
  return {
    kind,
    name: site.command.string,
    location: site.location,
    where: name === '' ? `command ${site.command.code}` : `command ${site.command.code} ${name}`,
  }
}

/** Empty strings and the "(OFF)" sentinel mean "no reference", not a file name. */
function namesAnAsset(name: string): boolean {
  return name !== '' && name !== '(OFF)'
}

function databaseReferences(project: Project): AssetReference[] {
  const database = project.database
  if (database === undefined) return []
  const location: Location = { file: 'RPG_RT.ldb' }
  const references: AssetReference[] = []
  const add = (kind: AssetKind, name: string, where: string): void => {
    if (!namesAnAsset(name)) return
    references.push({ kind, name, location, where })
  }

  for (const actor of database.actors) {
    add('CharSet', actor.characterName, `actor #${actor.id} characterName`)
    add('FaceSet', actor.faceName, `actor #${actor.id} faceName`)
  }
  for (const enemy of database.enemies) add('Monster', enemy.battlerName, `enemy #${enemy.id} battlerName`)
  for (const chipset of database.chipsets) add('ChipSet', chipset.chipsetName, `chipset #${chipset.id} chipsetName`)
  for (const animation of database.animations) {
    add(
      animation.large ? 'Battle2' : 'Battle',
      animation.animationName,
      `animation #${animation.id} animationName`,
    )
  }
  for (const terrain of database.terrains) {
    add('Backdrop', terrain.backgroundName, `terrain #${terrain.id} backgroundName`)
    add('Backdrop', terrain.backgroundAName, `terrain #${terrain.id} backgroundAName`)
    add('Backdrop', terrain.backgroundBName, `terrain #${terrain.id} backgroundBName`)
    add('Sound', terrain.footstep?.name ?? '', `terrain #${terrain.id} footstep`)
  }
  for (const battler of database.battleranimations ?? []) {
    for (const pose of battler.poses) {
      add('BattleCharSet', pose.battlerName, `battler animation #${battler.id} pose #${pose.id} battlerName`)
    }
    for (const weapon of battler.weapons) {
      add('BattleWeapon', weapon.weaponName, `battler animation #${battler.id} weapon #${weapon.id} weaponName`)
    }
  }

  const system = database.system
  add('CharSet', system.boatName, 'system boatName')
  add('CharSet', system.shipName, 'system shipName')
  add('CharSet', system.airshipName, 'system airshipName')
  add('Title', system.titleName, 'system titleName')
  add('GameOver', system.gameoverName, 'system gameoverName')
  add('System', system.systemName, 'system systemName')
  add('Backdrop', system.battletestBackground, 'system battletestBackground')
  add('System2', system.system2Name, 'system system2Name')
  add('Frame', system.frameName, 'system frameName')
  for (const [field, value] of Object.entries({
    titleMusic: system.titleMusic,
    battleMusic: system.battleMusic,
    battleEndMusic: system.battleEndMusic,
    innMusic: system.innMusic,
    boatMusic: system.boatMusic,
    shipMusic: system.shipMusic,
    airshipMusic: system.airshipMusic,
    gameoverMusic: system.gameoverMusic,
  })) {
    add('Music', value?.name ?? '', `system ${field}`)
  }
  for (const [field, value] of Object.entries({
    cursorSe: system.cursorSe,
    decisionSe: system.decisionSe,
    cancelSe: system.cancelSe,
    buzzerSe: system.buzzerSe,
    battleSe: system.battleSe,
    escapeSe: system.escapeSe,
    enemyAttackSe: system.enemyAttackSe,
    enemyDamagedSe: system.enemyDamagedSe,
    actorDamagedSe: system.actorDamagedSe,
    dodgeSe: system.dodgeSe,
    enemyDeathSe: system.enemyDeathSe,
    itemSe: system.itemSe,
  })) {
    add('Sound', value?.name ?? '', `system ${field}`)
  }

  return references
}

function mapReferences(project: Project): AssetReference[] {
  const references: AssetReference[] = []
  for (const map of project.maps) {
    const location: Location = { file: map.fileName, mapId: map.mapId }
    if (map.unit.parallaxName !== '') {
      references.push({
        kind: 'Panorama',
        name: map.unit.parallaxName,
        location,
        where: `map #${map.mapId} parallaxName`,
      })
    }
    for (const event of map.unit.events) {
      for (const page of event.pages) {
        if (page.characterName === '') continue
        references.push({
          kind: 'CharSet',
          name: page.characterName,
          location: { ...location, eventId: event.id, pageId: page.id },
          where: `map #${map.mapId} event #${event.id} page #${page.id} characterName`,
        })
      }
    }
  }
  for (const info of project.treeMap?.maps ?? []) {
    const location: Location = { file: 'RPG_RT.lmt', mapId: info.id }
    if (info.backgroundName !== '') {
      references.push({ kind: 'Backdrop', name: info.backgroundName, location, where: `map #${info.id} backgroundName` })
    }
    if (namesAnAsset(info.music.name)) {
      references.push({ kind: 'Music', name: info.music.name, location, where: `map #${info.id} music` })
    }
  }
  return references
}

/** Every stored asset reference of the project, including unreachable content. */
export function collectAssetReferences(project: Project): AssetReference[] {
  const references = [...databaseReferences(project), ...mapReferences(project)]
  const visit = (site: CommandSite): void => {
    const reference = commandReference(site)
    if (reference !== undefined) references.push(reference)
  }
  forEachCommand(project, visit)
  forEachBattleCommand(project, visit)
  return references
}
