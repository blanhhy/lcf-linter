import type { CommandSignature } from './types.js'
import { everywhereRange } from './types.js'

/**
 * Map-event commands: player visibility, sprite flashes and event movement.
 * Filled in by `docs/AGENTS/commands/README.md`; see that file for the workflow.
 */
export const MAP_SIGNATURES: readonly CommandSignature[] = [
  {
    code: 11310,
    name: 'PlayerVisibility',
    minParams: 1,
    params: [
      {
        name: 'visible',
        type: 'bool',
      },
    ],
  },
  {
    code: 11320,
    name: 'FlashSprite',
    minParams: 7,
    params: [
      {
        name: 'event',
        type: 'ref',
      },
      {
        name: 'red',
        type: 'range',
        ranges: everywhereRange(0, 31),
      },
      {
        name: 'green',
        type: 'range',
        ranges: everywhereRange(0, 31),
      },
      {
        name: 'blue',
        type: 'range',
        ranges: everywhereRange(0, 31),
      },
      {
        name: 'value',
        type: 'range',
        ranges: everywhereRange(0, 31),
      },
      {
        name: 'duration',
        type: 'range',
        ranges: everywhereRange(0, 1000),
      },
      {
        name: 'wait',
        type: 'bool',
      },
    ],
  },
  {
    code: 11330,
    name: 'MoveEvent',
    minParams: 4,
    // The move route is com.move_route, not a parameter. The manual sends the
    // reader to setmoveroute.htm:95-110 (character, frequency, repeat, skip).
    // EasyRPG and RPG_RT 2003 both read route steps from parameters[4..]
    // (game_interpreter.cpp:3237-3239; decomp.c:271474-271486), which the
    // rpgrt decoder already folds into move_route.
    params: [
      {
        name: 'eventId',
        type: 'ref',
      },
      {
        name: 'moveFrequency',
        type: 'range',
        ranges: everywhereRange(1, 8),
      },
      {
        name: 'flags',
        type: 'bitfield',
      },
      {
        name: 'skippable',
        type: 'bool',
      },
    ],
  },
  {
    code: 11340,
    name: 'ProceedWithMovement',
    minParams: 0,
    // No parameters. The manual says the event waits until the move route ends,
    // so a route that cannot finish stalls the game (waitforallmovement.htm:97-98).
    // EasyRPG sets wait_movement (game_interpreter_map.cpp:750-753); RPG_RT 2003
    // sets a flag (decomp.c:271520-271532).
    params: [],
  },
  {
    code: 11350,
    name: 'HaltAllMovement',
    minParams: 0,
    // No parameters. Interrupts all pending move routes (stopallmovement.htm:93,
    // 95). EasyRPG calls Game_Map::RemoveAllPendingMoves (game_interpreter_map.cpp:755-758);
    // RPG_RT 2003 walks the pending entries (decomp.c:271560-271580).
    params: [],
  },
]
