import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand, MapUnit } from 'rpgrt'
import { loadProject } from '../../../src/project/load.js'
import { moveRouteInvalid } from '../../../src/rules/commands/move-route-invalid.js'
import { toDiagnostics } from '../../../src/rules/types.js'
import { runtimeOfEngine } from '../../../src/runtimes/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'commands/move-route-invalid'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-move-route-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[]): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

function setCommands(map: MapUnit, commands: EventCommand[]): void {
  const page = map.events[0]?.pages[0]
  if (page !== undefined) page.eventCommands = commands
}

// The rule is registered by the lead; exercising check() directly keeps this
// test independent of src/rules/registry/commands.ts.
function ruleDiagnostics(directory: string) {
  const project = loadProject(directory, { encoding: 'cp932' })
  return toDiagnostics(moveRouteInvalid, moveRouteInvalid.check(project, { runtime: runtimeOfEngine(project.engine) }), runtimeOfEngine(project.engine))
}

/** MoveEvent's four fixed parameters followed by the packed route. */
function moveRoute(route: number[], flags = 0): EventCommand {
  return command(11330, [2, 8, flags, 0, ...route])
}

describe(RULE_ID, () => {
  it('reports nothing for a clean project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k')
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports nothing for ordinary move codes, including a trailing 0 (MoveUp)', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [
        // move_down x2, face_left, wait, switch_on/off, graphic, sound effect
        moveRoute([2, 2, 15, 23, 32, 3, 33, 3, 34, 4, 106, 105, 108, 108, 0, 35, 3, 115, 101, 49, 100, 100, 50]),
        // A trailing 0 is a real MoveUp step, not an end marker.
        moveRoute([1, 0]),
        // Empty route.
        moveRoute([]),
      ])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('decodes multi-element switch ids instead of treating the second element as a code', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      // 203 = 0x81 0x4b and 204 = 0x81 0x4c in the LCF 7-bit encoding.
      setCommands(map, [moveRoute([32, 129, 75, 33, 129, 76, 2])])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports an unknown move command code once, as a hint', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [moveRoute([12, 99, 14])])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'hint')
    assert.equal(diagnostics[0]?.location?.commandIndex, 0)
    assert.equal(
      diagnostics[0]?.message,
      'map #1 event #1 page #1 command #0: command 11330 MoveEvent (parameters[5]) uses move command code 99, which is not a move command; the runtime accepts the code and ignores it',
    )
  })

  it('keeps validating the route when parameters[2] carries flag bits', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      // bit 0 = repeat, bits 8-11 = variable event-id mode: both are header
      // bits, so the route (from parameters[4]) is still structural.
      setCommands(map, [moveRoute([99], 0x101)])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'hint')
  })

  it('reports a truncated tail once per command, as a warning', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [
        // switch_on without its switch id
        moveRoute([2, 32]),
        // play_sound_effect whose name length runs past the array
        moveRoute([35, 5, 65, 66]),
        // change_graphic missing the index after the name
        moveRoute([34, 2, 65, 66]),
      ])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 3)
    for (const diagnostic of diagnostics) assert.equal(diagnostic.severity, 'warning')
    assert.match(diagnostics[0]?.message ?? '', /\(parameters\[5\]\) has a truncated move route.*switch id of move command code 32/)
    assert.match(diagnostics[1]?.message ?? '', /\(parameters\[4\]\) has a truncated move route.*sound name of move command code 35/)
    assert.match(diagnostics[2]?.message ?? '', /\(parameters\[4\]\) has a truncated move route.*graphic index of move command code 34/)
  })

  it('does not treat a variable-addressed event id as an error', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [moveRoute([2, 2], 0x100)])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })
})
