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
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-message-'))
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

describe('message command signatures', () => {
  it('has no enum slots on the text-only commands', () => {
    for (const code of [10110, 12410, 22410]) {
      assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(code, [])]), [])
    }
  })

  it('accepts the two MessageOptions formats and all three positions', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10120, [0, 0, 1, 1])]), [])
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10120, [1, 2, 0, 0])]), [])
    for (const position of [0, 1, 2]) {
      assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10120, [0, position, 0, 0])]), [])
    }
  })

  it('reports a MessageOptions format or position outside the editor set', () => {
    const [transparent] = enumFindings('2k3', 'rpg_rt_2k3', [command(10120, [2, 0, 1, 1])])
    assert.match(transparent?.message ?? '', /parameter 0 \(transparent\) is 2/)

    const [position] = enumFindings('2k3', 'rpg_rt_2k3', [command(10120, [0, 3, 1, 1])])
    assert.equal(
      position?.message,
      'map #1 event #1 page #1 command #0: command 10120 MessageOptions parameter 1 (position) is 3; the rpg_rt_2k3 interpreter only handles 0, 1, 2 and does nothing else',
    )
  })

  it('does not treat the MessageOptions checkboxes as enums', () => {
    // positionFixed and continueEvents are booleans; any non-zero value is meaningful.
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10120, [1, 2, 2, 2])]), [])
  })

  it('accepts either face side and reports a third value', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10130, [0, 0, 0])]), [])
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10130, [7, 1, 1])]), [])

    const [rightSide] = enumFindings('2k3', 'rpg_rt_2k3', [command(10130, [0, 2, 1])])
    assert.equal(
      rightSide?.message,
      'map #1 event #1 page #1 command #0: command 10130 ChangeFaceGraphic parameter 1 (rightSide) is 2; the rpg_rt_2k3 interpreter only handles 0, 1 and does nothing else',
    )
  })

  it('does not treat the horizontal flip checkbox as an enum', () => {
    assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10130, [0, 0, 2])]), [])
  })

  it('accepts every ShowChoice cancel mode and reports one outside them', () => {
    for (const cancelType of [0, 1, 2, 3, 4, 5]) {
      assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10140, [cancelType])]), [])
    }

    const [cancelType] = enumFindings('2k3', 'rpg_rt_2k3', [command(10140, [6])])
    assert.equal(
      cancelType?.message,
      'map #1 event #1 page #1 command #0: command 10140 ShowChoice parameter 0 (cancelType) is 6; the rpg_rt_2k3 interpreter only handles 0, 1, 2, 3, 4, 5 and does nothing else',
    )
    assert.equal(enumFindings('2k3', 'rpg_rt_2k3', [command(10140, [-1])]).length, 1)
  })

  it('limits InputNumber digits in 2k3 and leaves the other runtimes open', () => {
    for (const digits of [1, 2, 3, 4, 5, 6]) {
      assert.deepEqual(enumFindings('2k3', 'rpg_rt_2k3', [command(10150, [digits, 1])]), [])
    }

    const [digits] = enumFindings('2k3', 'rpg_rt_2k3', [command(10150, [0, 1])])
    assert.equal(
      digits?.message,
      'map #1 event #1 page #1 command #0: command 10150 InputNumber parameter 0 (digits) is 0; the rpg_rt_2k3 interpreter only handles 1, 2, 3, 4, 5, 6 and does nothing else',
    )
    assert.equal(enumFindings('2k3', 'rpg_rt_2k3', [command(10150, [7, 1])]).length, 1)

    // 2000 only documents the stored value range, and EasyRPG accepts any positive count.
    assert.deepEqual(enumFindings('2k', 'rpg_rt_2k', [command(10150, [7, 1])]), [])
    assert.deepEqual(enumFindings('2k3', 'easyrpg', [command(10150, [7, 1])]), [])
  })
})
