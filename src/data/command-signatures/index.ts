import { ACTOR_SIGNATURES } from './actor.js'
import { BATTLE_SIGNATURES } from './battle.js'
import { CONTROL_SIGNATURES } from './control.js'
import { DATABASE_SIGNATURES } from './database.js'
import { EASYRPG_SIGNATURES } from './easyrpg.js'
import { FLOW_SIGNATURES } from './flow.js'
import { MESSAGE_SIGNATURES } from './message.js'
import { MOVEMENT_SIGNATURES } from './movement.js'
import { MANIACS_SIGNATURES } from './maniacs.js'
import { MAP_SIGNATURES } from './map.js'
import { PARTY_SIGNATURES } from './party.js'
import { PICTURE_SIGNATURES } from './picture.js'
import { SCREEN_SIGNATURES } from './screen.js'
import { SYSTEM_SIGNATURES } from './system.js'
import type { CommandSignature } from './types.js'

export type { CommandSignature, ParamSignature } from './types.js'
export { ALL_RUNTIMES, everywhere } from './types.js'

/**
 * Hand-checked command signatures. Each entry must be read in the Steam manual
 * page named by `manual`, in R48's per-layer schema for the editor's own view of
 * the slots, and in the interpreter under test for what happens to a value the
 * editor does not offer. Do not add a command from a generated table alone.
 */
export const ALL_COMMAND_SIGNATURES: readonly CommandSignature[] = [
  ...ACTOR_SIGNATURES,
  ...BATTLE_SIGNATURES,
  ...CONTROL_SIGNATURES,
  ...DATABASE_SIGNATURES,
  ...EASYRPG_SIGNATURES,
  ...FLOW_SIGNATURES,
  ...MESSAGE_SIGNATURES,
  ...MOVEMENT_SIGNATURES,
  ...MAP_SIGNATURES,
  ...MANIACS_SIGNATURES,
  ...PARTY_SIGNATURES,
  ...PICTURE_SIGNATURES,
  ...SCREEN_SIGNATURES,
  ...SYSTEM_SIGNATURES,
]

export const COMMAND_SIGNATURES: ReadonlyMap<number, CommandSignature> = new Map(
  ALL_COMMAND_SIGNATURES.map((signature) => [signature.code, signature]),
)

export const EASYRPG_EXTENSION_CODES: ReadonlySet<number> = new Set(
  EASYRPG_SIGNATURES.map((signature) => signature.code),
)

export const MANIACS_ONLY_CODES: ReadonlySet<number> = new Set(
  MANIACS_SIGNATURES.map((signature) => signature.code),
)
