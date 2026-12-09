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
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-flow-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[], string = ''): EventCommand {
  return { code, indent: 0, string, parameters }
}

function lintRules(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, engine, undefined, (map) => {
    const [page] = map.events[0]?.pages ?? []
    if (page !== undefined) page.eventCommands = eventCommands
  })
  return lintProject(directory, { encoding: 'cp932', runtime: runtime as never }).diagnostics.filter(
    (diagnostic) => diagnostic.ruleId === ENUM_RULE || diagnostic.ruleId === INT_RULE,
  )
}

function enumFindings(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  return lintRules(engine, runtime, eventCommands).filter((diagnostic) => diagnostic.ruleId === ENUM_RULE)
}

function intFindings(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  return lintRules(engine, runtime, eventCommands).filter((diagnostic) => diagnostic.ruleId === INT_RULE)
}

describe('flow command signatures', () => {
  // testbed/out/manual2003/controlswitches.htm:97-141.
  it('accepts every ControlSwitches target form and operation', () => {
    assert.deepEqual(
      enumFindings('2k3', 'rpg_rt_2k3', [
        command(10210, [0, 1, 0, 0]),
        command(10210, [1, 1, 5, 2]),
        command(10210, [2, 3, 0, 1]),
      ]),
      [],
    )
  })

  it('reports a ControlSwitches target form the interpreter does not handle', () => {
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(10210, [3, 1, 0, 0])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 10210 ControlSwitches parameter 0 (addressing) is 3; the rpg_rt_2k3 interpreter only handles 0, 1, 2 and does nothing else',
    )
  })

  it('reports a ControlSwitches change mode outside on/off/toggle', () => {
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(10210, [0, 1, 0, 3])])
    assert.match(diagnostic?.message ?? '', /command 10210 ControlSwitches parameter 3 \(value\) is 3/)
  })

  // game_interpreter.cpp:1086-1098 returns before the operation switch for
  // modes above 2, and CommandsGI_0.scm:114-125 writes a range end only for
  // addressing 1.
  it('does not judge the batch end slot of a single or indirect switch', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10210, [0, 1, 99, 0])]), [])
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10210, [2, 3, 99, 0])]), [])
  })

  // testbed/out/manual2003/controlvariables.htm:98-220.
  it('accepts the 2k3 ControlVars operations and operand kinds', () => {
    for (const operation of [0, 1, 2, 3, 4, 5]) {
      assert.deepEqual(
        enumFindings('2k3', 'rpg_rt_2k3', [command(10220, [0, 1, 0, operation, 0, 1, 0])]),
        [],
      )
    }
    for (const operand of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
      assert.deepEqual(
        enumFindings('2k3', 'rpg_rt_2k3', [command(10220, [0, 1, 0, 0, operand, 1, 0])]),
        [],
      )
    }
  })

  // game_interpreter.cpp:1353-1356 warns and returns for operation 6 without
  // the Maniacs patch; :1379-1393 implements the bit operations.
  it('reports a ControlVars operation above modulus outside Maniacs', () => {
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(10220, [0, 1, 0, 6, 0, 1, 0])])
    assert.match(diagnostic?.message ?? '', /command 10220 ControlVars parameter 3 \(operation\) is 6/)
    assert.deepEqual(
      enumFindings('2k3', 'maniacs', [command(10220, [0, 1, 0, 6, 0, 1, 0])]),
      [],
    )
    assert.deepEqual(
      enumFindings('2k3', 'maniacs', [command(10220, [0, 1, 0, 10, 0, 1, 0])]),
      [],
    )
    assert.equal(
      enumFindings('2k3', 'maniacs', [command(10220, [0, 1, 0, 11, 0, 1, 0])]).length,
      1,
    )
  })

  // game_interpreter.cpp:1133-1336 handles 0..8 in vanilla and 9..25 only with
  // the Maniacs patch.
  it('reports the Maniacs-only ControlVars operands outside Maniacs', () => {
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(10220, [0, 1, 0, 0, 9, 1, 0])])
    assert.match(diagnostic?.message ?? '', /command 10220 ControlVars parameter 4 \(operandType\) is 9/)
    assert.deepEqual(
      enumFindings('2k3', 'maniacs', [command(10220, [0, 1, 0, 0, 9, 1, 0])]),
      [],
    )
    assert.deepEqual(
      enumFindings('2k3', 'maniacs', [command(10220, [0, 1, 0, 0, 25, 1, 0])]),
      [],
    )
    assert.equal(
      enumFindings('2k3', 'maniacs', [command(10220, [0, 1, 0, 0, 26, 1, 0])]).length,
      1,
    )
  })

  // The 2000 manual lists only 0..7 (ecmd01/07.htm:32-48) while R48's 2k base
  // and EasyRPG also take 8, so the 2k slot is left unconstrained.
  it('does not judge the ControlVars operand kind on 2k', () => {
    assert.deepEqual(enumFindings('2k', 'rpg_rt_2k', [command(10220, [0, 1, 0, 0, 9, 1, 0])]), [])
  })

  // Manual controlvariables.htm:100-114 offers single, batch and indirect;
  // game_interpreter_shared.cpp:39-85 adds indirect batches (3) and expressions
  // (4) only under the Maniacs patch.
  it('reports the Maniacs-only ControlVars target forms outside Maniacs', () => {
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(10220, [3, 1, 2, 0, 0, 1, 0])])
    assert.match(diagnostic?.message ?? '', /command 10220 ControlVars parameter 0 \(addressing\) is 3/)
    assert.deepEqual(
      enumFindings('2k3', 'maniacs', [command(10220, [3, 1, 2, 0, 0, 1, 0])]),
      [],
    )
    assert.deepEqual(
      enumFindings('2k3', 'maniacs', [command(10220, [4, 1, 2, 0, 0, 1, 0])]),
      [],
    )
    assert.equal(
      enumFindings('2k3', 'maniacs', [command(10220, [5, 1, 2, 0, 0, 1, 0])]).length,
      1,
    )
  })

  // testbed/out/manual2003/controltimer.htm:96-150.
  it('accepts every TimerOperation variant', () => {
    assert.deepEqual(
      enumFindings('2k3', 'rpg_rt_2k3', [
        command(10230, [0, 0, 10, 0, 0, 0]),
        command(10230, [0, 1, 2, 0, 0, 1]),
        command(10230, [1, 0, 0, 1, 1, 0]),
        command(10230, [2, 0, 0, 0, 0, 1]),
      ]),
      [],
    )
  })

  it('reports a TimerOperation the handler returns false for', () => {
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(10230, [3, 0, 0, 0, 0, 0])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 10230 TimerOperation parameter 0 (operation) is 3; the rpg_rt_2k3 interpreter only handles 0, 1, 2 and does nothing else',
    )
  })

  // controltimer.htm:119-147 enables the operand only for Set Time and the
  // options only for Start; game_interpreter.cpp:1638-1653 reads the same slots.
  it('does not judge TimerOperation slots the chosen operation does not use', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10230, [1, 2, 0, 0, 0, 0])]), [])
    assert.deepEqual(intFindings('2k3', 'rpg_rt_2k3', [command(10230, [1, 0, 123456789, 1, 1, 0])]), [])
  })

  it('reports the TimerOperation operand mode and timer id', () => {
    const [mode] = enumFindings('2k3', 'rpg_rt_2k3', [command(10230, [0, 2, 10, 0, 0, 0])])
    assert.match(mode?.message ?? '', /command 10230 TimerOperation parameter 1 \(valueMode\) is 2/)
    const [timer] = enumFindings('2k3', 'rpg_rt_2k3', [command(10230, [0, 0, 10, 0, 0, 2])])
    assert.match(timer?.message ?? '', /command 10230 TimerOperation parameter 5 \(timerId\) is 2/)
  })

  // game_interpreter.cpp:1631-1633 reads the timer id only for 2k3 commands.
  it('does not judge a second timer on 2k', () => {
    assert.deepEqual(enumFindings('2k', 'rpg_rt_2k', [command(10230, [0, 0, 10, 0, 0, 2])]), [])
  })

  // testbed/out/manual2003/jumptolabel.htm:90-99; the label id is a reference.
  it('leaves the JumpToLabel id to the reference rules', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(12120, [1565166171])]), [])
  })

  // testbed/out/manual2003/loop.htm:92-95: 2k and 2k3 store no parameters.
  it('does not judge the Maniacs Loop parameters on 2k and 2k3', () => {
    assert.deepEqual(enumFindings('2k', 'rpg_rt_2k', [command(12210, [99, 0, 0, 0, 0])]), [])
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(12210, [99, 0, 0, 0, 0])]), [])
  })

  // game_interpreter.cpp:3874-3912: 0..5 are the Maniacs loop forms; other
  // types skip to EndLoop.
  it('checks the Maniacs Loop type', () => {
    for (const type of [0, 1, 2, 3, 4, 5]) {
      assert.deepEqual(enumFindings('2k3', 'maniacs', [command(12210, [type, 0, 1, 10, 0])]), [])
    }
    const [diagnostic] = enumFindings('2k3', 'maniacs', [command(12210, [6, 0, 1, 10, 0])])
    assert.match(diagnostic?.message ?? '', /command 12210 Loop parameter 0 \(type\) is 6/)
  })

  // testbed/out/manual2003/showchoices.htm:101-121: options 1..4 and the
  // cancel branch; window_message.cpp:839 maps the cancel choice to index 4.
  it('accepts the four ShowChoiceOption branches and the cancel branch', () => {
    for (const option of [0, 1, 2, 3, 4]) {
      assert.deepEqual(
        enumFindings('2k3', 'rpg_rt_2k3', [command(20140, [option])]),
        [],
      )
      assert.deepEqual(enumFindings('2k', 'rpg_rt_2k', [command(20140, [option])]), [])
    }
  })

  it('reports a ShowChoiceOption branch that no choice can reach', () => {
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(20140, [5])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 20140 ShowChoiceOption parameter 0 (optionIndex) is 5; the rpg_rt_2k3 interpreter only handles 0, 1, 2, 3, 4 and does nothing else',
    )
  })

  // endeventprocessing.htm:90-94, eraseevent.htm:90-97 and the ShowChoice end
  // marker take no parameters (R48 CommandsGI_0.scm:334-336,658-661,80);
  // stray numbers in those slots are not editor fields.
  it('does not invent parameters for the parameterless flow markers', () => {
    assert.deepEqual(
      enumFindings('2k3', 'rpg_rt_2k3', [
        command(12310, [7]),
        command(12320, [7, 8, 9]),
        command(20141, [7]),
      ]),
      [],
    )
    assert.deepEqual(
      intFindings('2k3', 'rpg_rt_2k3', [command(12310, [123456789])]),
      [],
    )
  })
})
