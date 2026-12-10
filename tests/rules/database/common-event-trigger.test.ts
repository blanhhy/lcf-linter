import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import type { Project } from '../../../src/model/project.js'
import { commonEventTrigger } from '../../../src/rules/database/common-event-trigger.js'

function message(): EventCommand {
  return { code: 10110, indent: 0, string: 'text', parameters: [] }
}

function projectWithCommonEvent(
  trigger: number,
  options: { switchFlag?: boolean; switchId?: number; commands?: EventCommand[] } = {},
): Project {
  return {
    directory: 'synthetic',
    engine: '2k3',
    encoding: 'cp932',
    database: {
      commonevents: [
        {
          id: 7,
          name: 'ce',
          trigger,
          switchFlag: options.switchFlag ?? false,
          switchId: options.switchId ?? 0,
          eventCommands: options.commands ?? [message()],
        },
      ],
    },
    treeMap: { start: { partyMapId: 1, partyX: 0, partyY: 0 }, maps: [{ id: 1, name: 'Map1' }] },
    maps: [],
    saves: [],
    loadFailures: [],
  } as unknown as Project
}

describe('database/common-event-trigger', () => {
  for (const trigger of [3, 4, 5]) {
    it(`accepts trigger ${trigger}`, () => {
      assert.deepEqual(commonEventTrigger.check(projectWithCommonEvent(trigger), { runtime: 'rpg_rt_2k3' }), [])
    })
  }

  for (const trigger of [0, 1, 2, 6]) {
    it(`reports trigger ${trigger}`, () => {
      const findings = commonEventTrigger.check(projectWithCommonEvent(trigger), { runtime: 'rpg_rt_2k3' })
      assert.equal(findings.length, 1)
      assert.equal(
        findings[0]?.message,
        `common event #7: the trigger is ${trigger}, but a common event runs on 3 (automatic), 4 (parallel) or 5 (called by a Call Event) and the runtime never runs any other value`,
      )
      assert.deepEqual(findings[0]?.location, { file: 'RPG_RT.ldb', commonEventId: 7 })
    })
  }

  it('reports a switch condition without a switch, which can never be satisfied', () => {
    const findings = commonEventTrigger.check(projectWithCommonEvent(3, { switchFlag: true, switchId: 0 }), {
      runtime: 'rpg_rt_2k3',
    })
    assert.equal(findings.length, 1)
    assert.equal(
      findings[0]?.message,
      'common event #7: the switch condition is on but no switch is selected, and switch 0 is never on, so the event never runs',
    )
  })

  it('ignores an empty common event', () => {
    assert.deepEqual(
      commonEventTrigger.check(projectWithCommonEvent(0, { commands: [] }), { runtime: 'rpg_rt_2k3' }),
      [],
    )
  })
})
