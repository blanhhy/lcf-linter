import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { lintProject } from '../../src/index.js'
import { writeSyntheticProject } from '../fixtures/synthetic-project.js'

const RULE_ID = 'commands/param-enum-range'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-screen-'))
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

function enumFindings(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  return lintCommand(engine, runtime, eventCommands).filter((diagnostic) => diagnostic.ruleId === RULE_ID)
}

function intFindings(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  return lintCommand(engine, runtime, eventCommands).filter(
    (diagnostic) => diagnostic.ruleId === 'commands/param-int-range',
  )
}

function rangeFindings(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  return lintCommand(engine, runtime, eventCommands).filter(
    (diagnostic) => diagnostic.ruleId === 'commands/param-editor-range',
  )
}

describe('screen command signatures', () => {
  // testbed/out/manual2003/hidescreen.htm:97 and showscreen.htm:97: one
  // transition setting, Default or a named transition.
  it('accepts the transitions the editor offers and reports an unknown one', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(11010, [-1])]), [])
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(11020, [20])]), [])
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(11010, [21])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.match(diagnostic?.message ?? '', /command 11010 EraseScreen parameter 0 \(transition\) is 21;/)
  })

  // testbed/out/manual2003/tintscreen.htm:97: R/G/B/S are 0~200%, Time is in
  // 0.1s. EasyRPG only clamps the channels at draw time (tone.h:87-91).
  it('records the 0..200% tint range even though EasyRPG clamps instead of failing', () => {
    assert.deepEqual(rangeFindings('2k3', 'easyrpg', [command(11030, [0, 200, 100, 100, 1000, 0])]), [])
    const [component] = rangeFindings('2k3', 'easyrpg', [command(11030, [201, 100, 100, 100, 0, 0])])
    assert.match(component?.message ?? '', /parameter 0 \(red\) is 201, outside the editor range 0\.\.200/)
    // The manual gives no upper bound for the time, so it stays an int slot.
    assert.deepEqual(rangeFindings('2k3', 'easyrpg', [command(11030, [100, 100, 100, 100, 1001, 0])]), [])
    // 201 is inside the integer range, so only the editor-range rule objects.
    assert.deepEqual(intFindings('2k3', 'easyrpg', [command(11030, [201, 100, 100, 100, 0, 0])]), [])
  })

  // testbed/out/manual2003/flashscreen.htm:97-101: 0~31 flash color, 0~1000
  // duration, and the 2k3-only Start/End Flash mode.
  it('lets 2k3 choose a flash mode but treats a 2k file as a one-shot', () => {
    assert.deepEqual(rangeFindings('2k3', 'rpg_rt_2k3', [command(11040, [0, 0, 0, 31, 1000, 0, 1])]), [])
    assert.equal(rangeFindings('2k3', 'rpg_rt_2k3', [command(11040, [32, 0, 0, 31, 0, 0, 0])]).length, 1)
    const [diagnostic] = enumFindings('2k3', 'easyrpg', [command(11040, [0, 0, 0, 31, 0, 0, 3])])
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 11040 FlashScreen parameter 6 (flashType) is 3; the easyrpg interpreter only handles 0, 1, 2 and does nothing else',
    )
    assert.deepEqual(enumFindings('2k', 'rpg_rt_2k', [command(11040, [0, 0, 0, 31, 0, 0, 3])]), [])
  })

  // testbed/out/manual2003/shakescreen.htm:98-100: 9-level power and speed,
  // 0~1000 duration, and the 2k3-only Start/End Shake mode.
  it('lets 2k3 choose a shake mode but treats a 2k file as a one-shot', () => {
    assert.deepEqual(rangeFindings('2k3', 'rpg_rt_2k3', [command(11050, [9, 1, 1000, 0, 2])]), [])
    assert.equal(rangeFindings('2k3', 'rpg_rt_2k3', [command(11050, [10, 1, 10, 0, 0])]).length, 1)
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(11050, [1, 1, 10, 0, 3])])
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 11050 ShakeScreen parameter 4 (shakeType) is 3; the rpg_rt_2k3 interpreter only handles 0, 1, 2 and does nothing else',
    )
    assert.deepEqual(enumFindings('2k', 'rpg_rt_2k', [command(11050, [1, 1, 10, 0, 3])]), [])
  })

  // testbed/out/manual2003/scrollmap.htm:95-99: direction, distance and speed
  // apply only to Shift Position, speed and wait also to Return to Origin.
  it('checks pan direction and speed only in the modes that read them', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(11060, [2, 3, 2, 4, 0])]), [])
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(11060, [3, 0, 0, 4, 1])]), [])
    // Mode 0 leaves the direction, distance and speed slots uninitialized.
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(11060, [0, 6, 553817, 0, 0])]), [])
    assert.deepEqual(intFindings('2k3', 'rpg_rt_2k3', [command(11060, [0, 6, 553817, 0, 0])]), [])
    const [direction] = enumFindings('2k3', 'rpg_rt_2k3', [command(11060, [2, 4, 2, 4, 0])])
    assert.match(direction?.message ?? '', /parameter 1 \(direction\) is 4;/)
    const [speed] = rangeFindings('2k3', 'rpg_rt_2k3', [command(11060, [2, 0, 1, 7, 0])])
    assert.match(speed?.message ?? '', /parameter 3 \(speed\) is 7, outside the editor range 1\.\.6/)
  })

  // R48 CommandsGI_M.scm:170 and game_interpreter_map.cpp:666-695: Maniacs
  // adds the four pixel-pan modes.
  it('lets Maniacs use the pixel-pan modes', () => {
    assert.deepEqual(enumFindings('2k3', 'maniacs', [command(11060, [4, 0, 0, 0, 0])]), [])
    assert.equal(enumFindings('2k3', 'rpg_rt_2k3', [command(11060, [4, 0, 0, 0, 0])]).length, 1)
  })

  // testbed/out/manual2003/setweathereffects.htm:95-98: 5 types in 2k3, but
  // 2k has only None/Rain/Snow and treats a higher type as None
  // (game_interpreter.cpp:2723-2725).
  it('limits 2k weather to the three effects it has', () => {
    assert.deepEqual(enumFindings('2k', 'rpg_rt_2k', [command(11070, [2, 2])]), [])
    const [diagnostic] = enumFindings('2k', 'rpg_rt_2k', [command(11070, [3, 2])])
    assert.match(diagnostic?.message ?? '', /command 11070 WeatherEffects parameter 0 \(type\) is 3;/)
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(11070, [4, 2])]), [])
  })

  it('checks weather strength only when an effect is chosen', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(11070, [0, 317])]), [])
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(11070, [1, 3])])
    assert.match(diagnostic?.message ?? '', /parameter 1 \(strength\) is 3;/)
  })

  // testbed/out/manual2003/erasepicture.htm:97: Single / Batch / Variable, and
  // the 2k3 1.12 idType slot read by game_interpreter.cpp:3137-3183.
  it('checks the erase-picture mode only where the slot is read', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(11130, [1, 2, 3])]), [])
    const [diagnostic] = enumFindings('2k3', 'easyrpg', [command(11130, [1, 3, 3])])
    assert.match(diagnostic?.message ?? '', /command 11130 ErasePicture parameter 1 \(idType\) is 3;/)
    assert.deepEqual(enumFindings('2k3', 'maniacs', [command(11130, [1, 5, 0])]), [])
    assert.deepEqual(enumFindings('2k', 'rpg_rt_2k', [command(11130, [1, 9, 3])]), [])
  })

  // testbed/out/manual2003/showanimationb.htm:97-101: animation id, target,
  // wait and the whole-map flag; there is no closed value set to check.
  it('accepts the map animation ids and flags without enum findings', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(11210, [1, 10005, 1, 1])]), [])
    assert.deepEqual(enumFindings('2k', 'rpg_rt_2k', [command(11210, [1, 10001, 0, 0])]), [])
  })
})
