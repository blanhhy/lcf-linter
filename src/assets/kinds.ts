/**
 * Asset directories under the project root. LCF stores only the bare basename,
 * without an extension: the runtime decides which file in the directory to open.
 */
export type AssetKind =
  | 'Backdrop'
  | 'Battle'
  | 'Battle2'
  | 'BattleCharSet'
  | 'BattleWeapon'
  | 'CharSet'
  | 'ChipSet'
  | 'FaceSet'
  | 'Frame'
  | 'GameOver'
  | 'Monster'
  | 'Music'
  | 'Panorama'
  | 'Picture'
  | 'Sound'
  | 'System'
  | 'System2'
  | 'Title'
  | 'Movie'

export const ASSET_KINDS: readonly AssetKind[] = [
  'Backdrop',
  'Battle',
  'Battle2',
  'BattleCharSet',
  'BattleWeapon',
  'CharSet',
  'ChipSet',
  'FaceSet',
  'Frame',
  'GameOver',
  'Monster',
  'Music',
  'Panorama',
  'Picture',
  'Sound',
  'System',
  'System2',
  'Title',
  'Movie',
]

export function isAssetKind(name: string): name is AssetKind {
  return (ASSET_KINDS as readonly string[]).includes(name)
}
