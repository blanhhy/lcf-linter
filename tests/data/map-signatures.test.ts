import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { lintProject } from '../../src/index.js'
import { writeSyntheticProject } from '../fixtures/synthetic-project.js'

const ENUM_RULE_ID = 'commands/param-enum-range'
const RANGE_RULE_ID = 'commands/param-editor-range'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-map-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[]): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

function lintCommand(runtime: string, eventCommands: EventCommand[]) {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, '2k3', undefined, (map) => {
    const [page] = map.events[0]?.pages ?? []
    if (page === undefined) return
    page.eventCommands = eventCommands
  })
  return lintProject(directory, { encoding: 'cp932', runtime: runtime as never }).diagnostics
}

function findings(runtime: string, ruleId: string, eventCommands: EventCommand[]) {
  return lintCommand(runtime, eventCommands).filter((diagnostic) => diagnostic.ruleId === ruleId)
}

describe('map command signatures', () => {
  // testbed/out/manual2003/showhideplayer.htm:97: ON hides, OFF shows. The
  // slot is a bool, so no enum or range rule reads it and both values are silent.
  it('accepts both transparency settings without a finding', () => {
    assert.deepEqual(findings('easyrpg', ENUM_RULE_ID, [command(11310, [0])]), [])
    assert.deepEqual(findings('easyrpg', ENUM_RULE_ID, [command(11310, [1])]), [])
    assert.deepEqual(findings('easyrpg', RANGE_RULE_ID, [command(11310, [0])]), [])
  })

  // testbed/out/manual2003/flashevent.htm:97: colour and value 0~31, duration
  // 0~1000 (tenths of a second). The 0 and 31 boundaries are legal, one past
  // either end is reported as a hint (param-editor-range).
  it('accepts the 0~31 colour and value boundaries on EasyRPG', () => {
    assert.deepEqual(findings('easyrpg', RANGE_RULE_ID, [command(11320, [10005, 0, 0, 0, 0, 0, 0])]), [])
    assert.deepEqual(findings('easyrpg', RANGE_RULE_ID, [command(11320, [10005, 31, 31, 31, 31, 1000, 1])]), [])
  })

  it('reports each colour and value slot one past its editor range', () => {
    const [red] = findings('easyrpg', RANGE_RULE_ID, [command(11320, [10005, 32, 0, 0, 0, 0, 0])])
    assert.equal(red?.severity, 'hint')
    assert.match(red?.message ?? '', /command 11320 FlashSprite parameter 1 \(red\) is 32, outside the editor range 0\.\.31/)

    const [green] = findings('easyrpg', RANGE_RULE_ID, [command(11320, [10005, 0, -1, 0, 0, 0, 0])])
    assert.match(green?.message ?? '', /parameter 2 \(green\) is -1, outside the editor range 0\.\.31/)

    const [blue] = findings('easyrpg', RANGE_RULE_ID, [command(11320, [10005, 0, 0, 32, 0, 0, 0])])
    assert.match(blue?.message ?? '', /parameter 3 \(blue\) is 32, outside the editor range 0\.\.31/)

    const [value] = findings('easyrpg', RANGE_RULE_ID, [command(11320, [10005, 0, 0, 0, 32, 0, 0])])
    assert.match(value?.message ?? '', /parameter 4 \(value\) is 32, outside the editor range 0\.\.31/)
  })

  it('reports the duration one past 1000 and accepts the 1000 boundary', () => {
    assert.deepEqual(findings('easyrpg', RANGE_RULE_ID, [command(11320, [10005, 0, 0, 0, 0, 1000, 0])]), [])
    const [duration] = findings('easyrpg', RANGE_RULE_ID, [command(11320, [10005, 0, 0, 0, 0, 1001, 0])])
    assert.equal(
      duration?.message,
      'map #1 event #1 page #1 command #0: command 11320 FlashSprite parameter 5 (duration) is 1001, outside the editor range 0..1000',
    )
  })

  // testbed/out/manual2003/setmoveroute.htm:97: frequency 1 to 8 levels. The
  // range is an editor hint, so the interpreter's replacement of 0 or 9 by 6
  // (game_interpreter.cpp:3229-3232) is not repeated here.
  it('accepts the frequency boundaries 1 and 8 on RPG_RT 2003', () => {
    assert.deepEqual(findings('rpg_rt_2k3', RANGE_RULE_ID, [command(11330, [10005, 1, 0, 0])]), [])
    assert.deepEqual(findings('rpg_rt_2k3', RANGE_RULE_ID, [command(11330, [10005, 8, 0, 0])]), [])
  })

  it('reports a move frequency of 0 or 9 as outside the editor range', () => {
    const [low] = findings('rpg_rt_2k3', RANGE_RULE_ID, [command(11330, [10005, 0, 0, 0])])
    assert.equal(low?.severity, 'hint')
    assert.match(low?.message ?? '', /command 11330 MoveEvent parameter 1 \(moveFrequency\) is 0, outside the editor range 1\.\.8/)

    const [high] = findings('rpg_rt_2k3', RANGE_RULE_ID, [command(11330, [10005, 9, 0, 0])])
    assert.match(high?.message ?? '', /parameter 1 \(moveFrequency\) is 9, outside the editor range 1\.\.8/)
  })

  // testbed/out/manual2003/waitforallmovement.htm:95 and stopallmovement.htm:95:
  // "There are no settings", so there is no slot for either rule to read.
  it('keeps the parameterless movement commands silent', () => {
    assert.deepEqual(lintCommand('rpg_rt_2k3', [command(11340, [])]).filter((d) => d.ruleId === ENUM_RULE_ID), [])
    assert.deepEqual(lintCommand('rpg_rt_2k3', [command(11350, [])]).filter((d) => d.ruleId === RANGE_RULE_ID), [])
  })
})
