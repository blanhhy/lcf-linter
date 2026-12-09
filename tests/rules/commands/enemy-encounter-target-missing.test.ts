import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { command, findingsOf, lintSpec } from '../../matrix/harness.js'

const RULE_ID = 'commands/enemy-encounter-target-missing'

// 10710 layout: [mode (0 = fixed, 1 = variable), troop id, ...]
function battleProcessing(troopId: number, mode = 0): ReturnType<typeof command> {
  return command(10710, [mode, troopId, 0, 0, 0, 0, 0, 0, 0])
}

describe(RULE_ID, () => {
  it('reports a fixed troop id that does not exist', () => {
    const diagnostics = findingsOf(lintSpec({ mapCommands: [battleProcessing(99)] }), RULE_ID)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'warning')
    assert.deepEqual(diagnostics[0]?.location, {
      file: 'Map0001.lmu',
      mapId: 1,
      eventId: 1,
      pageId: 1,
      commandIndex: 0,
    })
    assert.match(
      diagnostics[0]?.message ?? '',
      /starts a battle with troop #99, which does not exist; the battle is skipped and the victory branch runs/,
    )
  })

  it('accepts a fixed troop id that exists', () => {
    const diagnostics = findingsOf(
      lintSpec({ troopCommands: [], mapCommands: [battleProcessing(1)] }),
      RULE_ID,
    )
    assert.deepEqual(diagnostics, [])
  })

  it('reports troop id 0, which is not a legal fixed troop', () => {
    const diagnostics = findingsOf(
      lintSpec({ troopCommands: [], mapCommands: [battleProcessing(0)] }),
      RULE_ID,
    )
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /troop #0/)
  })

  it('reports a missing troop from a common event', () => {
    const diagnostics = findingsOf(
      lintSpec({ commonEventCommands: [battleProcessing(42)] }),
      RULE_ID,
    )
    assert.equal(diagnostics.length, 1)
    assert.deepEqual(diagnostics[0]?.location, { file: 'RPG_RT.ldb', commonEventId: 1, commandIndex: 0 })
  })

  it('does not check the troop id in variable mode', () => {
    const diagnostics = findingsOf(
      lintSpec({ mapCommands: [battleProcessing(99, 1)] }),
      RULE_ID,
    )
    assert.deepEqual(diagnostics, [])
  })

  it('does not check troop pages, where the battle command is 13150 instead', () => {
    assert.deepEqual(findingsOf(lintSpec({ troopCommands: [battleProcessing(99)] }), RULE_ID), [])
  })

  it('does not report a command whose troop id parameter is missing', () => {
    assert.deepEqual(findingsOf(lintSpec({ mapCommands: [command(10710, [0])] }), RULE_ID), [])
  })

  it('reports on the 2k engine too', () => {
    const diagnostics = findingsOf(
      lintSpec({ engine: '2k', mapCommands: [battleProcessing(99)] }),
      RULE_ID,
    )
    assert.equal(diagnostics.length, 1)
  })
})
