import type { CommandSignature, ParamSignature } from './types.js'
import { everywhere } from './types.js'

/**
 * The target choice the whole actor-command family shares: whole party, one fixed
 * actor, or the actor whose id is read from a variable
 * (R48 SchemaScripting.scm:14 `get_actors_mode`; changeexp.htm:97-115,
 * changehp.htm:99-117, changestate.htm:97-115). R48 stores the actor id and the
 * variable id in the same slot and switches on the mode
 * (CommandsGI_0.scm:175-177 `(P 1 _ int)` `(v 1 target actor_id)`
 * `(v 2 targetVar var_id)`), which is why `actorId` is a `ref` rather than an
 * actor-only slot.
 */
const TARGET_PARAMS: readonly ParamSignature[] = [
  {
    name: 'targetMode',
    type: 'enum',
    domains: everywhere([0, 1, 2]),
  },
  {
    name: 'actorId',
    type: 'ref',
    active: (parameters) => parameters[0] !== 0,
  },
]

/**
 * The operands of ChangeExp/ChangeHP share a slot layout: 0 constant, 1 variable
 * (R48 CommandsGI_0.scm:180-182, 248-250). Maniacs reuses the mode slot for the
 * indirect/switch forms; EasyRPG hands every mode to ValueOrVariable, whose
 * default template supports all five under Maniacs and returns -1 for 2-4 under
 * the base runtimes (game_interpreter_shared.cpp:101-128).
 */
const VALUE_MODE: ParamSignature = {
  name: 'valueMode',
  type: 'enum',
  domains: {
    rpg_rt_2k: [0, 1],
    rpg_rt_2k3: [0, 1],
    easyrpg: [0, 1],
    maniacs: [0, 1, 2, 3, 4],
  },
}

export const ACTOR_SIGNATURES: readonly CommandSignature[] = [
  {
    code: 10410,
    name: 'ChangeExp',
    minParams: 6,
    // The 2000 manual has the same three choices and calls the command
    // experience increase/decrease (testbed/out/manual/utf8/ecmd01/12.htm:14-21); it caps the constant at
    // 1~999999, 2k3 at 1~9999999 (changeexp.htm:141).
    params: [
      ...TARGET_PARAMS,
      {
        name: 'operation',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      VALUE_MODE,
      {
        name: 'value',
        type: 'int',
      },
      {
        name: 'showMessage',
        type: 'bool',
      },
    ],
  },
  {
    code: 10460,
    name: 'ChangeHP',
    minParams: 6,
    // 2000: testbed/out/manual/utf8/ecmd01/17.htm:14-21, constant 1~999 under the default data; 2k3 caps
    // it at 1~9999 (changehp.htm:145). Reducing HP is a flag, not a negative
    // operand: EasyRPG negates the operand when parameters[2] is nonzero
    // (game_interpreter.cpp:1925-1931).
    params: [
      ...TARGET_PARAMS,
      {
        name: 'remove',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      VALUE_MODE,
      {
        name: 'value',
        type: 'int',
      },
      {
        name: 'lethal',
        type: 'bool',
      },
    ],
  },
  {
    code: 10480,
    name: 'ChangeCondition',
    minParams: 4,
    // 2k3 calls this Change State (changestate.htm); 2000 calls it status change
    // (testbed/out/manual/utf8/ecmd01/19.htm:14-20).
    params: [
      ...TARGET_PARAMS,
      {
        name: 'remove',
        type: 'enum',
        domains: everywhere([0, 1]),
      },
      {
        name: 'stateId',
        type: 'ref',
      },
    ],
  },
  {
    code: 10610,
    name: 'ChangeHeroName',
    minParams: 1,
    // 2000 calls this the hero name change (testbed/out/manual/utf8/ecmd01/22.htm:3-14); 2k3 renamed the
    // hero to actor (changeactorname.htm:93-97).
    params: [
      {
        name: 'actorId',
        type: 'ref',
      },
    ],
  },
  {
    code: 10620,
    name: 'ChangeHeroTitle',
    minParams: 1,
    // 2000: hero title change, testbed/out/manual/utf8/ecmd01/23.htm:3-14.
    params: [
      {
        name: 'actorId',
        type: 'ref',
      },
    ],
  },
  {
    code: 10630,
    name: 'ChangeSpriteAssociation',
    minParams: 3,
    // 2000 calls it the walking graphic (testbed/out/manual/utf8/ecmd01/24.htm:3-14); R48's description
    // says "appears in battle" but the command sets the map charset
    // (game_actor.cpp:845-856).
    params: [
      {
        name: 'actorId',
        type: 'ref',
      },
      {
        name: 'characterIndex',
        type: 'int',
      },
      {
        name: 'transparent',
        type: 'bool',
      },
    ],
  },
  {
    code: 10640,
    name: 'ChangeActorFace',
    minParams: 2,
    // 2000: face graphic change, testbed/out/manual/utf8/ecmd01/25.htm:3-14.
    params: [
      {
        name: 'actorId',
        type: 'ref',
      },
      {
        name: 'faceIndex',
        type: 'int',
      },
    ],
  },
]
