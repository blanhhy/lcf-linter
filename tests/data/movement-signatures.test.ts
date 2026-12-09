import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { lintProject } from '../../src/index.js'
import { writeSyntheticProject } from '../fixtures/synthetic-project.js'

const ENUM_RULE = 'commands/param-enum-range'
const INT_RULE = 'commands/param-int-range'
const COMMAND_RULES = [ENUM_RULE, INT_RULE]
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-movement-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[]): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

function lintCommand(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, engine, undefined, (map) => {
    const [page] = map.events[0]?.pages ?? []
    if (page === undefined) return
    page.eventCommands = eventCommands
  })
  return lintProject(directory, { encoding: 'cp932', runtime: runtime as never }).diagnostics
}

function lintRules(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  return lintCommand(engine, runtime, eventCommands).filter((diagnostic) =>
    COMMAND_RULES.includes(diagnostic.ruleId),
  )
}

function enumFindings(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  return lintCommand(engine, runtime, eventCommands).filter((diagnostic) => diagnostic.ruleId === ENUM_RULE)
}

describe('movement command signatures', () => {
  // testbed/out/manual2003/transferplayer.htm:90-99, getplayerlocation.htm:90-96,
  // movetovariablelocation.htm:90-97, getonoffvehicle.htm:90-102,
  // setvehiclelocation.htm:90-105, seteventlocation.htm:90-107,
  // swapeventlocation.htm:90-99, getterrainid.htm:90-107, geteventlocation.htm:90-108.
  it('accepts every editor-offered value', () => {
    assert.deepEqual(
      lintRules('2k3', 'rpg_rt_2k3', [
        command(10810, [1, 3, 4, 0]),
        command(10820, [1, 2, 3]),
        command(10830, [1, 2, 3]),
        command(10840, []),
        command(10850, [0, 0, 1, 3, 4]),
        command(10860, [1, 0, 3, 4, 0]),
        command(10870, [1, 2]),
        command(10910, [0, 3, 4, 1]),
        command(10920, [1, 3, 4, 1]),
      ]),
      [],
    )
  })

  // R48 SchemaScriptingMonolith.scm:486 has 0 ignored, 1 up, 2 right, 3 down,
  // 4 left; game_interpreter_map.cpp:607-611 subtracts one before SetDirection.
  it('checks the Teleport direction only against the 2k3 enum', () => {
    for (const direction of [0, 1, 2, 3, 4]) {
      assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10810, [1, 3, 4, direction])]), [])
    }
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(10810, [1, 3, 4, 5])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.match(diagnostic?.message ?? '', /command 10810 Teleport parameter 3 \(direction\) is 5/)
    // A 2k command stores no direction parameter at all.
    assert.deepEqual(enumFindings('2k', 'rpg_rt_2k', [command(10810, [1, 3, 4])]), [])
  })

  // game_interpreter.cpp:2324-2339: 0..2 are the three vehicles and -1 moves
  // the party (the RPG_RT value for "not in a vehicle"); anything else is warned
  // about and ignored.
  it('accepts the three vehicles and the party value, and reports another id', () => {
    for (const vehicle of [-1, 0, 1, 2]) {
      assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10850, [vehicle, 0, 1, 3, 4])]), [])
    }
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(10850, [3, 0, 1, 3, 4])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.match(diagnostic?.message ?? '', /command 10850 SetVehicleLocation parameter 0 \(vehicle\) is 3/)
  })

  it('allows both SetVehicleLocation location forms', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10850, [1, 1, 2, 3, 4])]), [])
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(10850, [1, 2, 2, 3, 4])])
    assert.match(diagnostic?.message ?? '', /parameter 1 \(valueMode\) is 2/)
  })

  // game_interpreter.cpp:2395-2405 reads the direction slot only when valueMode
  // is 0; the variable form leaves it at whatever the editor had on its stack.
  it('checks ChangeEventLocation direction only for constant locations', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10860, [1, 0, 3, 4, 5])]).length, 1)
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10860, [1, 1, 3, 4, 5])]), [])
  })

  // Two ids for 2k/2k3; the Maniacs form appends one mode bitfield at index 2
  // (game_interpreter.cpp:2410-2412, game_interpreter_shared.cpp:136-151).
  it('does not treat the optional TradeEventLocations mode slot as an event id', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10870, [1, 2, 99])]), [])
    assert.deepEqual(enumFindings('2k3', 'maniacs', [command(10870, [1, 2, 17])]), [])
  })

  it('checks the location mode of StoreTerrainID and StoreEventID', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10910, [1, 3, 4, 1])]), [])
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10920, [1, 3, 4, 1])]), [])
    const [terrain] = enumFindings('2k3', 'rpg_rt_2k3', [command(10910, [2, 3, 4, 1])])
    assert.match(terrain?.message ?? '', /command 10910 StoreTerrainID parameter 0 \(valueMode\) is 2/)
    const [event] = enumFindings('2k3', 'rpg_rt_2k3', [command(10920, [2, 3, 4, 1])])
    assert.match(event?.message ?? '', /command 10920 StoreEventID parameter 0 \(valueMode\) is 2/)
  })
})
