import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { CommonEvent, EventCommand, MapUnit } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'commands/teleport-target-missing'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-teleport-target-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[]): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

function teleport(operation: number, mapId: number): EventCommand {
  return command(11810, [operation, mapId, 3, 4, 0, 1])
}

function setCommands(map: MapUnit, commands: EventCommand[]): void {
  const page = map.events[0]?.pages[0]
  if (page !== undefined) page.eventCommands = commands
}

function commonEvent(id: number, eventCommands: EventCommand[]): CommonEvent {
  return { id, name: `ce-${id}`, trigger: 0, switchFlag: false, switchId: 1, eventCommands }
}

function ruleDiagnostics(directory: string) {
  return lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID)
}

describe(RULE_ID, () => {
  it('reports nothing when the add target is a loaded map', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [teleport(0, 1)])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports an add target that is missing from the map tree', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [command(10110, []), teleport(0, 42)])
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    const [diagnostic] = diagnostics
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(diagnostic?.location?.commandIndex, 1)
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #1: command 11810 TeleportTargets (parameters[1]) adds teleport target map #42, which does not exist in the project\'s map tree; using the target stops the game with an error',
    )
  })

  it('accepts an area node that exists only in the map tree', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      setCommands(map, [teleport(0, 2)])
    }, (treeMap) => {
      const root = treeMap.maps[0]
      assert.ok(root !== undefined)
      treeMap.maps.push({ ...root, id: 2, name: 'Area', type: 2 })
      treeMap.treeOrder = [1, 2]
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })

  it('reports a missing add target inside a common event', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      database.commonevents = [commonEvent(3, [teleport(0, 42)])]
    })
    const diagnostics = ruleDiagnostics(directory)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commonEventId, 3)
    assert.match(diagnostics[0]?.message ?? '', /^common event #3 command #0: command 11810 TeleportTargets/)
  })

  it('ignores remove operations for a missing map', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', undefined, (map) => {
      setCommands(map, [teleport(1, 42)])
    })
    assert.deepEqual(ruleDiagnostics(directory), [])
  })
})
