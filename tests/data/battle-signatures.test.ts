import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { Database, EventCommand } from 'rpgrt'
import { defaultRecord } from 'rpgrt'
import { lintProject } from '../../src/index.js'
import { writeSyntheticProject } from '../fixtures/synthetic-project.js'

const ENUM_RULE = 'commands/param-enum-range'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-battle-signatures-'))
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
 * Battle commands really live in troop pages, but `forEachCommand` walks only map
 * events and common events (src/rules/commands/walk.ts:47-69), so the enum rule
 * never visits a troop page. These tests put the command in a map event to reach
 * the rule; the rule itself does not depend on the location. The walker gap is
 * reported with this batch.
 */
function lintMap(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, engine, undefined, (map) => {
    const [page] = map.events[0]?.pages ?? []
    if (page !== undefined) page.eventCommands = eventCommands
  })
  return lintProject(directory, { encoding: 'cp932', runtime: runtime as never }).diagnostics
}

function enumFindings(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  return lintMap(engine, runtime, eventCommands).filter(
    (diagnostic) => diagnostic.ruleId === ENUM_RULE,
  )
}

function lintTroop(commands: EventCommand[]) {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, '2k3', (database) => {
    type TroopPage = Database['troops'][number]['pages'][number]
    const page = {
      ...(defaultRecord('TroopPage', '2k3') as object),
      id: 1,
      eventCommands: commands,
    } as unknown as TroopPage
    database.troops = [
      {
        ...(defaultRecord('Troop', '2k3') as unknown as Database['troops'][number]),
        id: 1,
        pages: [page],
      },
    ]
  })
  return lintProject(directory, { encoding: 'cp932', runtime: 'rpg_rt_2k3' }).diagnostics
}

describe('battle command signatures', () => {
  // testbed/out/manual2003/forceescape.htm:97: Entire party / All enemies /
  // Enemy character 1~8; R48 SchemaScripting.scm:49 names the same three modes.
  it('accepts every ForceFlee target the 2k3 editor offers', () => {
    for (const mode of [0, 1, 2]) {
      assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(1006, [mode, 1, 0])]), [])
    }
  })

  it('reports a ForceFlee target the interpreter does not handle', () => {
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(1006, [3, 1, 0])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 1006 ForceFlee parameter 0 (mode) is 3; the rpg_rt_2k3 interpreter only handles 0, 1, 2 and does nothing else',
    )
  })

  // EasyRPG returns before the mode switch on a 2k game
  // (game_interpreter_battle.cpp:286-288), and the 2000 editor has no such
  // command, so the signature has no rpg_rt_2k domain to judge.
  it('does not judge ForceFlee on 2k, where the whole command is skipped', () => {
    assert.deepEqual(enumFindings('2k', 'rpg_rt_2k', [command(1006, [3, 1, 0])]), [])
  })

  // testbed/out/manual2003/changeenemyhp.htm:100: Constant / Variable /
  // Percentage in 2k3; the 2000 page (becmd/13.htm:19) has only the first two.
  it('accepts the ChangeMonsterHP percentage mode in 2k3 and EasyRPG, not in 2k', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(13110, [0, 0, 2, 50, 1])]), [])
    assert.deepEqual(enumFindings('2k3', 'maniacs', [command(13110, [0, 0, 2, 50, 1])]), [])
    assert.deepEqual(enumFindings('2k', 'easyrpg', [command(13110, [0, 0, 2, 50, 1])]), [])

    const [diagnostic] = enumFindings('2k', 'rpg_rt_2k', [command(13110, [0, 0, 2, 50, 1])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 13110 ChangeMonsterHP parameter 2 (valueMode) is 2; the rpg_rt_2k interpreter only handles 0, 1 and does nothing else',
    )
  })

  it('reports a ChangeMonsterHP mode beyond the interpreter switch', () => {
    assert.equal(enumFindings('2k3', 'rpg_rt_2k3', [command(13110, [0, 0, 3, 50, 1])]).length, 1)
  })

  // changeenemymp.htm:100 lists only Constant and Variable; the handler switch
  // has only cases 0 and 1 (game_interpreter_battle.cpp:426-433).
  it('has no percentage operand for ChangeMonsterMP', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(13120, [0, 0, 0, 10])]), [])
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(13120, [0, 1, 1, 10])]), [])
    assert.equal(enumFindings('2k3', 'rpg_rt_2k3', [command(13120, [0, 0, 2, 10])]).length, 1)
  })

  // changeenemyhp.htm:99 / changeenemymp.htm:99 / changeenemystate.htm:98:
  // increase-or-decrease (add-or-remove for the state) is a two-value switch.
  it('reports a change direction outside increase/decrease', () => {
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(13130, [0, 2, 1])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 13130 ChangeMonsterCondition parameter 1 (remove) is 2; the rpg_rt_2k3 interpreter only handles 0, 1 and does nothing else',
    )
  })

  // R48 CommandsGI_B.scm:60 types the state as `state_id`; a large value is a
  // reference-rule concern, not an integer-range one.
  it('leaves the state id to the reference rules', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(13130, [0, 0, 1565166171])]), [])
  })

  it('checks the encounter setup mode and gates its optional 2k3 battle mode', () => {
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [
      command(10710, [0, 1, 3, 0, 0, 0, 0, 0, 0, 0]),
    ])
    assert.equal(diagnostic?.ruleId, ENUM_RULE)
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 10710 EnemyEncounter parameter 2 (battleType) is 3; the rpg_rt_2k3 interpreter only handles 0, 1, 2 and does nothing else',
    )
    assert.deepEqual(enumFindings('2k', 'rpg_rt_2k', [command(10710, [0, 1, 0, 0, 0, 0])]), [])
  })

  it('checks shop modes and the item-reference tail starts at parameter 4', () => {
    const [mode] = enumFindings('2k3', 'rpg_rt_2k3', [command(10720, [3, 0, 0, 0, 1])])
    assert.equal(mode?.ruleId, ENUM_RULE)
    assert.equal(
      mode?.message,
      'map #1 event #1 page #1 command #0: command 10720 OpenShop parameter 0 (buySellType) is 3; the rpg_rt_2k3 interpreter only handles 0, 1, 2 and does nothing else',
    )

    const [item] = lintMap('2k3', 'rpg_rt_2k3', [command(10720, [0, 0, 0, 0, 1, 999])]).filter(
      (diagnostic) => diagnostic.ruleId === 'commands/db-id-missing',
    )
    assert.equal(item?.ruleId, 'commands/db-id-missing')
    assert.match(item?.message ?? '', /\(parameters\[5\]\) references Item #999/)
  })

  it('uses the second inn parameter for price and checks its editor range', () => {
    const [diagnostic] = lintMap('2k3', 'rpg_rt_2k3', [command(10730, [0, 1000000, 0])]).filter(
      (finding) => finding.ruleId === 'commands/param-editor-range',
    )
    assert.equal(diagnostic?.ruleId, 'commands/param-editor-range')
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 10730 ShowInn parameter 1 (price) is 1000000, outside the editor range 0..999999',
    )
  })

  it('checks the name-entry charset and treats the actor id as 1-based', () => {
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(10740, [1, 2, 0])])
    assert.equal(diagnostic?.ruleId, ENUM_RULE)
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 10740 EnterHeroName parameter 1 (charset) is 2; the rpg_rt_2k3 interpreter only handles 0, 1 and does nothing else',
    )
  })

  it('checks the optional battle-animation ally flag only when that slot is present', () => {
    const [diagnostic] = lintTroop([command(13260, [1, -1, 0, 2])]).filter(
      (finding) => finding.ruleId === ENUM_RULE,
    )
    assert.equal(diagnostic?.ruleId, ENUM_RULE)
    assert.equal(
      diagnostic?.message,
      'troop #1 page #1 command #0: command 13260 ShowBattleAnimation_B parameter 3 (targetPlayerParty) is 2; the rpg_rt_2k3 interpreter only handles 0, 1 and does nothing else',
    )
  })

  it('limits battle conditional branch types to the battle interpreter switch', () => {
    const [diagnostic] = lintTroop([command(13310, [6, 1, 0, 0, 0])]).filter(
      (finding) => finding.ruleId === ENUM_RULE,
    )
    assert.equal(diagnostic?.ruleId, ENUM_RULE)
    assert.equal(
      diagnostic?.message,
      'troop #1 page #1 command #0: command 13310 ConditionalBranch_B parameter 0 (condition) is 6; the rpg_rt_2k3 interpreter only handles 0, 1, 2, 3, 4, 5 and does nothing else',
    )

    // parameters[4] is the operator only for condition 1 (variable comparison).
    assert.deepEqual(
      lintTroop([command(13310, [0, 1, 0, 0, 99])]).filter(
        (finding) => finding.ruleId === ENUM_RULE,
      ),
      [],
    )
  })
})
