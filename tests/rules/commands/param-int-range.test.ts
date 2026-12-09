import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const RULE_ID = 'commands/param-int-range'
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-int-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function command(code: number, parameters: number[]): EventCommand {
  return { code, indent: 0, string: '', parameters }
}

/** 11110 ShowPicture: parameters[2] is the picture x, an int slot. */
function picture(x: number): EventCommand {
  return command(11110, [1, 0, x, 0, 0, 100, 0, 0, 100, 100, 100, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0])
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

describe(RULE_ID, () => {
  it('accepts a 2k value up to six digits and reports seven', () => {
    assert.deepEqual(lintCommand('2k', 'rpg_rt_2k', [picture(999999)]), [])
    const [diagnostic] = lintCommand('2k', 'rpg_rt_2k', [picture(1000000)])
    assert.equal(diagnostic?.ruleId, RULE_ID)
    assert.equal(diagnostic?.severity, 'warning')
    assert.equal(
      diagnostic?.message,
      'map #1 event #1 page #1 command #0: command 11110 ShowPicture parameter 2 (x) is 1000000, outside the rpg_rt_2k integer range -999999..999999; the runtime truncates it',
    )
  })

  it('accepts seven digits under 2k3 and reports eight', () => {
    assert.deepEqual(lintCommand('2k3', 'rpg_rt_2k3', [picture(9999999)]), [])
    const [diagnostic] = lintCommand('2k3', 'rpg_rt_2k3', [picture(10000000)])
    assert.equal(diagnostic?.ruleId, RULE_ID)
    assert.match(diagnostic?.message ?? '', /outside the rpg_rt_2k3 integer range -9999999\.\.9999999/)
  })

  it('gives EasyRPG the wider of its two variable limits', () => {
    assert.deepEqual(lintCommand('2k3', 'easyrpg', [picture(9999999)]), [])
    const [diagnostic] = lintCommand('2k3', 'easyrpg', [picture(10000000)])
    assert.equal(diagnostic?.ruleId, RULE_ID)
  })

  it('lets Maniacs carry any int32', () => {
    assert.deepEqual(lintCommand('2k3', 'maniacs', [picture(10000000)]), [])
    assert.deepEqual(lintCommand('2k3', 'maniacs', [picture(2147483647)]), [])
  })

  it('ignores negative values inside the range and other slot types', () => {
    assert.deepEqual(lintCommand('2k', 'rpg_rt_2k', [picture(-999999)]), [])
    // MessageOptions parameters are bool/enum, not int: no range applies.
    assert.deepEqual(lintCommand('2k', 'rpg_rt_2k', [command(10120, [1, 2, 3, 1000000])]), [])
  })

  it('ignores the slots an unused extension leaves uninitialized', () => {
    // 11110 with effect mode 0 and no spritesheet: parameter 13 (effect power) is
    // dead, so the editor leaves a stack value there.
    const dead = picture(0)
    dead.parameters[13] = 4459594
    assert.deepEqual(lintCommand('2k3', 'rpg_rt_2k3', [dead]), [])
    // 12330 CallEvent: parameter 2 is an unknown int in the editor.
    const callEvent = lintCommand('2k3', 'rpg_rt_2k3', [command(12330, [0, 1, 1565166171])])
    assert.deepEqual(
      callEvent.filter((diagnostic) => diagnostic.ruleId === RULE_ID),
      [],
    )
  })
})
