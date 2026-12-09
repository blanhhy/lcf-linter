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
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-actor-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[], string = ''): EventCommand {
  return { code, indent: 0, string, parameters }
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

function findings(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  return lintCommand(engine, runtime, eventCommands).filter(
    (diagnostic) => diagnostic.ruleId === ENUM_RULE || diagnostic.ruleId === INT_RULE,
  )
}

describe('actor command signatures', () => {
  // testbed/out/manual2003/changeexp.htm:97-115: target is Entire Party / Fixed /
  // Variable, the same three modes R48 calls get_actors_mode
  // (SchemaScripting.scm:14). game_interpreter.cpp:1574-1607 has no case for 3.
  it('accepts the three target choices and reports a fourth', () => {
    for (const targetMode of [0, 1, 2]) {
      assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10410, [targetMode, 1, 0, 0, 100, 0])]), [])
    }
    const [diagnostic] = findings('2k3', 'rpg_rt_2k3', [command(10410, [3, 1, 0, 0, 100, 0])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 10410 ChangeExp parameter 0 (targetMode) is 3; the rpg_rt_2k3 interpreter only handles 0, 1, 2 and does nothing else',
    )
  })

  // testbed/out/manual2003/changeexp.htm:123-131: Increase/Decrease.
  // game_interpreter.cpp:1563-1571 negates the operand only for 1.
  it('accepts both ChangeExp operations and reports a third', () => {
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10410, [1, 1, 0, 0, 100, 0])]), [])
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10410, [1, 1, 1, 0, 100, 0])]), [])
    const [diagnostic] = findings('2k3', 'rpg_rt_2k3', [command(10410, [1, 1, 2, 0, 100, 0])])
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 10410 ChangeExp parameter 2 (operation) is 2; the rpg_rt_2k3 interpreter only handles 0, 1 and does nothing else',
    )
  })

  // game_interpreter_shared.cpp:101-128: mode 2-4 are Maniacs-only; the base
  // runtimes turn them into -1 instead of reading the variable.
  it('lets only Maniacs read the ChangeExp operand indirectly', () => {
    assert.deepEqual(findings('2k3', 'maniacs', [command(10410, [1, 1, 0, 2, 1, 0])]), [])
    assert.deepEqual(findings('2k3', 'maniacs', [command(10410, [1, 1, 0, 3, 1, 0])]), [])
    assert.deepEqual(findings('2k3', 'maniacs', [command(10410, [1, 1, 0, 4, 1, 0])]), [])
    const [diagnostic] = findings('2k3', 'rpg_rt_2k3', [command(10410, [1, 1, 0, 2, 1, 0])])
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 10410 ChangeExp parameter 3 (valueMode) is 2; the rpg_rt_2k3 interpreter only handles 0, 1 and does nothing else',
    )
  })

  // R48 stores the target in one slot and marks it `_ int` for the entire-party
  // mode (CommandsGI_0.scm:175-177). The value's boundary is param-int-range's
  // concern; this only proves the signature gates the slot off for mode 0.
  it('does not check the actor slot when the target is the entire party', () => {
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10410, [0, 20000000, 0, 0, 100, 0])]), [])
    const [diagnostic] = findings('2k3', 'rpg_rt_2k3', [command(10410, [1, 20000000, 0, 0, 100, 0])])
    assert.equal(diagnostic?.ruleId, INT_RULE)
  })

  // changehp.htm:127-135 Increase/Decrease, :159 Allow Death.
  // game_interpreter.cpp:1925-1931 negates the operand for any nonzero remove
  // value and hands the flag to ChangeHp (game_battler.cpp:486-488).
  it('accepts the two ChangeHP operations and keeps its flags booleans', () => {
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10460, [1, 1, 0, 0, 100, 0])]), [])
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10460, [1, 1, 1, 0, 100, 1])]), [])
    // Any nonzero value means "allow death"; 2 is not an editor option but the
    // interpreter still reads it as true, so it is not an enum error.
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10460, [1, 1, 1, 0, 100, 2])]), [])
    // A negative constant decreases HP without the remove flag; the editor's
    // 1~9999 is not a runtime limit.
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10460, [1, 1, 0, 0, -5, 0])]), [])
    const [diagnostic] = findings('2k3', 'rpg_rt_2k3', [command(10460, [1, 1, 2, 0, 100, 0])])
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 10460 ChangeHP parameter 2 (remove) is 2; the rpg_rt_2k3 interpreter only handles 0, 1 and does nothing else',
    )
  })

  // changestate.htm:123-131: Add/Remove; game_interpreter.cpp:1969-1980.
  it('accepts add and remove for ChangeCondition and types the state as a reference', () => {
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10480, [1, 1, 0, 1])]), [])
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10480, [1, 1, 1, 1])]), [])
    const [diagnostic] = findings('2k3', 'rpg_rt_2k3', [command(10480, [1, 1, 2, 1])])
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 10480 ChangeCondition parameter 2 (remove) is 2; the rpg_rt_2k3 interpreter only handles 0, 1 and does nothing else',
    )
    // stateId is an id, not an enum: an unknown state is db-id-missing's job.
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10480, [1, 1, 0, 9999])]), [])
  })

  // changeactorname.htm:97 and changeactornickname.htm:97: the new text is the
  // command string, capped at 12 characters; only the actor id is a parameter.
  it('does not type the new name or title as a numeric field', () => {
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10610, [1], 'Alex')]), [])
    assert.deepEqual(findings('2k', 'rpg_rt_2k', [command(10610, [1], 'Alex')]), [])
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10620, [1], 'Dr.')]), [])
    // Maniacs adds the string-variable id at parameter 2 and a mode bitfield at
    // parameter 1; neither is one of the typed slots.
    assert.deepEqual(findings('2k3', 'maniacs', [command(10610, [1, 0, 999999], '')]), [])
  })

  // changeactorgraphic.htm:99-100 and changeactorfaceset.htm:100: the cell is
  // picked from the sheet; game_actor.cpp:296-304,845-856 store it unchecked.
  it('does not type the sprite or face cell as an enum', () => {
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10630, [1, 7, 0], 'Hero')]), [])
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10630, [1, 7, 1], 'Hero')]), [])
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10640, [1, 15], 'Face')]), [])
    // A cell past the 8-cell charset or 16-cell faceset is stored, not rejected;
    // the signature deliberately has no closed set here.
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10630, [1, 8, 0], 'Hero')]), [])
    assert.deepEqual(findings('2k3', 'rpg_rt_2k3', [command(10640, [1, 16], 'Face')]), [])
  })
})
