import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { Database, EventCommand } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import { lintProject } from '../../src/index.js'
import { COMMAND_SIGNATURES } from '../../src/data/command-signatures/index.js'
import { writeSyntheticProject } from '../fixtures/synthetic-project.js'

const ENUM_RULE = 'commands/param-enum-range'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-battle-event-signatures-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[], string = ''): EventCommand {
  return { code, indent: 0, string, parameters }
}

/**
 * Battle-event commands live in troop pages. The enum rule walks both map and
 * battle command lists (src/rules/commands/walk.ts:44-45 in the rule), so a
 * troop page is enough; the location then reads "troop #1 page #1 command #0".
 */
function lintTroop(
  commands: EventCommand[],
  engine: '2k' | '2k3' = '2k3',
  runtime = 'rpg_rt_2k3',
) {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, engine, (database) => {
    type TroopPage = Database['troops'][number]['pages'][number]
    const page = {
      ...(defaultRecord('TroopPage', engine) as object),
      id: 1,
      eventCommands: commands,
    } as unknown as TroopPage
    database.troops = [
      {
        ...(defaultRecord('Troop', engine) as unknown as Database['troops'][number]),
        id: 1,
        pages: [page],
      },
    ]
  })
  return lintProject(directory, { encoding: 'cp932', runtime: runtime as never }).diagnostics
}

function enumFindings(
  commands: EventCommand[],
  engine: '2k' | '2k3' = '2k3',
  runtime = 'rpg_rt_2k3',
) {
  return lintTroop(commands, engine, runtime).filter(
    (diagnostic) => diagnostic.ruleId === ENUM_RULE,
  )
}

describe('battle event command signatures', () => {
  // changeactorclass.htm:97-102: the target (entire party / fixed actor /
  // variable), the level reset and the two effect choices are the editor's
  // options; R48 names the same closed sets (SchemaScripting.scm:43-44).
  it('accepts every ChangeClass mode the 2k3 editor offers', () => {
    assert.deepEqual(enumFindings([command(1008, [0, 0, 1, 0, 0, 0, 0])]), [])
    assert.deepEqual(enumFindings([command(1008, [1, 2, 3, 1, 1, 2, 1])]), [])
    assert.deepEqual(enumFindings([command(1008, [2, 5, 1, 0, 2, 3, 0])]), [])
    assert.deepEqual(enumFindings([command(1008, [1, 2, 3, 0, 2, 3, 0])], '2k3', 'easyrpg'), [])
    assert.deepEqual(enumFindings([command(1008, [1, 2, 3, 0, 2, 3, 0])], '2k3', 'maniacs'), [])
  })

  it('reports a ChangeClass skill mode outside no-change/replace/add', () => {
    const [diagnostic] = enumFindings([command(1008, [0, 0, 1, 0, 3, 0, 0])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      'troop #1 page #1 command #0: command 1008 ChangeClass parameter 4 (skillMode) is 3; the rpg_rt_2k3 interpreter only handles 0, 1, 2 and does nothing else',
    )
  })

  // EasyRPG returns before reading any slot on a 2k game
  // (game_interpreter.cpp:4148-4150) and the 2000 editor has no class command,
  // so the signature has no rpg_rt_2k domain to judge.
  it('does not judge ChangeClass on 2k, where the whole command is skipped', () => {
    assert.deepEqual(enumFindings([command(1008, [0, 0, 1, 0, 3, 0, 0])], '2k', 'rpg_rt_2k'), [])
  })

  // changebattlecommands.htm:93-97: the target is the same three-way choice and
  // the command dropdown is a database list, not a closed enum.
  it('reports a ChangeBattleCommands target outside party/fixed/variable', () => {
    assert.deepEqual(enumFindings([command(1009, [1, 2, 3, 1])]), [])

    const [diagnostic] = enumFindings([command(1009, [3, 2, 3, 1])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      'troop #1 page #1 command #0: command 1009 ChangeBattleCommands parameter 0 (targetMode) is 3; the rpg_rt_2k3 interpreter only handles 0, 1, 2 and does nothing else',
    )
  })

  // 10500 has no manual page in either extraction; R48 keeps it in the 2k
  // command list (CommandsGI_0.scm:289-303) and EasyRPG reads all eight slots
  // with no engine gate (game_interpreter.cpp:2003-2028).
  it('accepts every SimulatedAttack target and checks its mode', () => {
    assert.deepEqual(enumFindings([command(10500, [0, 0, 100, 50, 50, 10, 0, 0])]), [])
    assert.deepEqual(enumFindings([command(10500, [2, 7, 100, 50, 50, 10, 1, 9])]), [])
    assert.deepEqual(enumFindings([command(10500, [1, 2, 100, 50, 50, 10, 0, 0])], '2k', 'rpg_rt_2k'), [])

    const [diagnostic] = enumFindings([command(10500, [4, 1, 100, 50, 50, 10, 0, 0])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      'troop #1 page #1 command #0: command 10500 SimulatedAttack parameter 0 (targetMode) is 4; the rpg_rt_2k3 interpreter only handles 0, 1, 2 and does nothing else',
    )
  })

  // A battle-result branch marker has no parameter: EasyRPG dispatches it with
  // a minimum size of 0 and CommandOptionGeneric reads only com.indent
  // (game_interpreter_map.cpp:197, 374-376; game_interpreter.cpp:913-923).
  it('never reads a parameter from the battle-result branch markers', () => {
    assert.deepEqual(enumFindings([command(20710, [7])]), [])
    assert.deepEqual(enumFindings([command(20720, [7])]), [])
    assert.deepEqual(enumFindings([command(20730, [7])]), [])
  })

  // R48 CommandsGI_B.scm:92-107 declares only the string slot and layout
  // directives for 23310/23311; the handlers ignore the commands entirely
  // (game_interpreter_battle.cpp:635-641).
  it('never reads a parameter from the battle branch markers', () => {
    assert.deepEqual(enumFindings([command(23310, [42])]), [])
    assert.deepEqual(enumFindings([command(23311, [42])]), [])
  })

  // 5001-5005 are the English 2k3 release commands; the manual says "There are
  // no settings" on each page and EasyRPG gates the handlers with
  // Player::IsRPG2k3ECommands().
  it('declares the English-release commands with no parameters', () => {
    for (const code of [5001, 5002, 5003, 5004, 5005]) {
      const signature = COMMAND_SIGNATURES.get(code)
      assert.ok(signature !== undefined, `${code} has no signature`)
      assert.equal(signature?.params.length, 0, `${code} should be parameterless`)
    }
    assert.deepEqual(enumFindings([command(5002, [9])]), [])
  })
})
