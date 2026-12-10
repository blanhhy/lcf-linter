import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import type { Project } from '../../../src/model/project.js'
import { eventPageTrigger } from '../../../src/rules/map/event-page-trigger.js'

function message(): EventCommand {
  return { code: 10110, indent: 0, string: 'text', parameters: [] }
}

function projectWithPage(trigger: number, commands: EventCommand[]): Project {
  return {
    directory: 'synthetic',
    engine: '2k',
    encoding: 'cp932',
    treeMap: { start: { partyMapId: 1, partyX: 0, partyY: 0 }, maps: [{ id: 1, name: 'Map1' }] },
    maps: [
      {
        fileName: 'Map0001.lmu',
        mapId: 1,
        unit: {
          events: [
            {
              id: 2,
              name: 'event',
              x: 0,
              y: 0,
              pages: [{ id: 3, trigger, eventCommands: commands }],
            },
          ],
        },
      },
    ],
    saves: [],
    loadFailures: [],
  } as unknown as Project
}

describe('map/event-page-trigger', () => {
  for (const trigger of [0, 1, 2, 3, 4]) {
    it(`accepts trigger ${trigger}`, () => {
      assert.deepEqual(eventPageTrigger.check(projectWithPage(trigger, [message()]), { runtime: 'rpg_rt_2k3' }), [])
    })
  }

  it('reports a trigger outside the map event page range', () => {
    const findings = eventPageTrigger.check(projectWithPage(5, [message()]), { runtime: 'rpg_rt_2k3' })
    assert.equal(findings.length, 1)
    assert.equal(
      findings[0]?.message,
      'map #1 event #2 page #3: the trigger is 5, but a map event page runs on 0 (action key), 1 (touched by the player), 2 (touches the player), 3 (autorun) or 4 (parallel) and the runtime never runs any other value',
    )
    assert.deepEqual(findings[0]?.location, { file: 'Map0001.lmu', mapId: 1, eventId: 2, pageId: 3 })
  })

  it('ignores an empty page with a bad trigger', () => {
    assert.deepEqual(eventPageTrigger.check(projectWithPage(9, []), { runtime: 'rpg_rt_2k3' }), [])
  })
})
