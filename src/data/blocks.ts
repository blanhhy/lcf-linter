// Block pairs from references/events.md section 2 (documentary, not RPG_RT-measured).
// lenient: the opener only opens a block when one of its branch separators follows (events.md section 2 note).

export interface BlockFamily {
  readonly name: string
  readonly opener: number
  readonly separators: readonly number[]
  readonly closer: number
  readonly lenient: boolean
  // Whether the commands between the opener and the first separator form a body
  // that must end with End. The choice opener carries its option texts instead
  // of a body, and a lenient opener only starts a block once a separator appears.
  readonly bodyFromOpener: boolean
}

export type BlockRoleKind = 'opener' | 'separator' | 'closer'

export interface BlockRole {
  readonly family: BlockFamily
  readonly kind: BlockRoleKind
}

export const BLOCK_FAMILIES: readonly BlockFamily[] = [
  { name: 'choice', opener: 10140, separators: [20140], closer: 20141, lenient: false, bodyFromOpener: false },
  { name: 'conditional', opener: 12010, separators: [22010], closer: 22011, lenient: false, bodyFromOpener: true },
  { name: 'loop', opener: 12210, separators: [], closer: 22210, lenient: false, bodyFromOpener: true },
  { name: 'battle-conditional', opener: 13310, separators: [23310], closer: 23311, lenient: false, bodyFromOpener: true },
  { name: 'battle-result', opener: 10710, separators: [20710, 20711, 20712], closer: 20713, lenient: true, bodyFromOpener: false },
  { name: 'shop', opener: 10720, separators: [20720, 20721], closer: 20722, lenient: true, bodyFromOpener: false },
  { name: 'inn', opener: 10730, separators: [20730, 20731], closer: 20732, lenient: true, bodyFromOpener: false },
]

export const BLOCK_ROLES: ReadonlyMap<number, BlockRole> = new Map(
  BLOCK_FAMILIES.flatMap((family): [number, BlockRole][] => [
    [family.opener, { family, kind: 'opener' }],
    ...family.separators.map((code): [number, BlockRole] => [code, { family, kind: 'separator' }]),
    [family.closer, { family, kind: 'closer' }],
  ]),
)
