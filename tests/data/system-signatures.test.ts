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
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-system-signatures-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[], string = ''): EventCommand {
  return { code, indent: 0, string, parameters }
}

function allFindings(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, engine, undefined, (map) => {
    const [page] = map.events[0]?.pages ?? []
    if (page !== undefined) page.eventCommands = eventCommands
  })
  return lintProject(directory, { encoding: 'cp932', runtime: runtime as never }).diagnostics
}

function enumFindings(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  return allFindings(engine, runtime, eventCommands).filter((diagnostic) => diagnostic.ruleId === ENUM_RULE)
}

function intFindings(engine: '2k' | '2k3', runtime: string, eventCommands: EventCommand[]) {
  return allFindings(engine, runtime, eventCommands).filter((diagnostic) => diagnostic.ruleId === INT_RULE)
}

describe('system command signatures', () => {
  // playmovie.htm:100: Constant or Variable for the display position.
  it('accepts both PlayMovie display-position modes', () => {
    for (const mode of [0, 1]) {
      assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(11560, [mode, 10, 20, 320, 240], 'movie.avi')]), [])
    }
  })

  it('reports a PlayMovie display-position mode the interpreter does not handle', () => {
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(11560, [2, 10, 20, 320, 240], 'movie.avi')])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 11560 PlayMovie parameter 0 (mode) is 2; the rpg_rt_2k3 interpreter only handles 0, 1 and does nothing else',
    )
  })

  // setteleportationpoint.htm:97-99: Operation Add or Remove.
  it('accepts adding and removing teleport targets', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(11810, [0, 5, 10, 20, 0, 0])]), [])
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(11810, [1, 5])]), [])
  })

  it('reports a teleport-target operation the interpreter does not distinguish', () => {
    const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(11810, [2, 5])])
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 11810 TeleportTargets parameter 0 (remove) is 2; the rpg_rt_2k3 interpreter only handles 0, 1 and does nothing else',
    )
  })

  // teleportationonoff.htm:98, changeescapeaccess.htm:97,
  // changesaveaccess.htm:98, changemenuaccess.htm:96: Disable or Enable.
  it('accepts Disable and Enable for every access command', () => {
    for (const code of [11820, 11840, 11930, 11960]) {
      for (const allowed of [0, 1]) {
        assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(code, [allowed])]), [])
      }
    }
  })

  it('reports an access value outside Disable/Enable', () => {
    const cases = [
      [11820, 'ChangeTeleportAccess', 'teleportationonoff.htm:90-100'],
      [11840, 'ChangeEscapeAccess', 'changeescapeaccess.htm:90-100'],
      [11930, 'ChangeSaveAccess', 'changesaveaccess.htm:90-101'],
      [11960, 'ChangeMainMenuAccess', 'changemenuaccess.htm:90-98'],
    ] as const
    for (const [code, name, manual] of cases) {
      const [diagnostic] = enumFindings('2k3', 'rpg_rt_2k3', [command(code, [2])])
      assert.equal(diagnostic?.severity, 'warning')
      assert.equal(
        diagnostic?.message,
        `map #1 event #1 page #1 command #0: command ${code} ${name} parameter 0 (allowed) is 2; the rpg_rt_2k3 interpreter only handles 0, 1 and does nothing else`,
      )
    }
  })

  // game_interpreter.cpp:3528-3532 reads x, y, switchOn and switchId only when
  // the operation is Add; R48 SchemaScriptingMonolith.scm:524-530 leaves the
  // switch id uninitialized when requireSwitch is 0. 123456789 is outside every
  // integer range, so the silence proves the gate and not the value.
  it('does not judge the slots a Remove teleport target leaves uninitialized', () => {
    assert.deepEqual(
      intFindings('2k3', 'rpg_rt_2k3', [command(11810, [1, 5, 123456789, 123456789, 1, 5])]),
      [],
    )
    assert.equal(intFindings('2k3', 'rpg_rt_2k3', [command(11810, [0, 5, 123456789, 10, 0, 0])]).length, 1)
  })

  // The 11910 selector is an EasyRPG/Maniacs extension with no closed set in
  // the manual or R48, so there is no domain to judge.
  it('leaves the OpenSaveMenu system-function extension alone', () => {
    assert.deepEqual(enumFindings('2k3', 'maniacs', [command(11910, [8])]), [])
    assert.deepEqual(enumFindings('2k3', 'maniacs', [command(11910, [200, 0, 1, 0, 1])]), [])
  })

  it('has no enum domain for commands the editor only configures with numbers, references or checkboxes', () => {
    const commands = [
      command(11510, [0, 100, 100, 50], 'theme.mid'),
      command(11520, [500]),
      command(11530, []),
      command(11540, []),
      command(11550, [100, 100, 50], 'hit.wav'),
      command(11610, [1, 1, 0, 1, 1, 0, 1, 1, 1, 1]),
      command(11710, [2]),
      command(11720, [1, 0, 0, 4, 0, 0], 'sky'),
      command(11740, [30]),
      command(11750, [0, 5000, 5001]),
      command(11830, [1, 10, 10, 0, 0]),
      command(11950, []),
    ]
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', commands), [])
  })
})
