import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { command, findingsOf, lintSpec } from '../../matrix/harness.js'

const RULE_ID = 'commands/enemy-encounter-target-not-hidden'

function showHiddenMonster(slot: number): ReturnType<typeof command> {
  return command(13150, [slot])
}

describe(RULE_ID, () => {
  it('reports a slot whose troop member is not set to appear midway', () => {
    const diagnostics = findingsOf(
      lintSpec({ troopCommands: [showHiddenMonster(1)] }),
      RULE_ID,
    )
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'hint')
    assert.deepEqual(diagnostics[0]?.location, { file: 'RPG_RT.ldb' })
    assert.match(
      diagnostics[0]?.message ?? '',
      /^Troop #1 page #1 command #0: command 13150 ShowHiddenMonster targets enemy slot #1, but that troop member is not set to appear midway/,
    )
  })

  it('does not report a slot whose troop member is set to appear midway', () => {
    const diagnostics = findingsOf(
      lintSpec({
        troopCommands: [showHiddenMonster(0)],
        database: (database) => {
          const member = database.troops[0]?.members[0]
          if (member !== undefined) member.invisible = true
        },
      }),
      RULE_ID,
    )
    assert.deepEqual(diagnostics, [])
  })

  it('does not report an out-of-range slot (left to commands/battle-slot-out-of-range)', () => {
    const diagnostics = findingsOf(
      lintSpec({ troopCommands: [showHiddenMonster(9)], troopMembers: 2 }),
      RULE_ID,
    )
    assert.deepEqual(diagnostics, [])
  })

  it('does not report a negative or missing slot parameter', () => {
    assert.deepEqual(
      findingsOf(lintSpec({ troopCommands: [showHiddenMonster(-1), command(13150, [])] }), RULE_ID),
      [],
    )
  })

  it('does not report the command outside troop pages', () => {
    assert.deepEqual(findingsOf(lintSpec({ mapCommands: [showHiddenMonster(0)] }), RULE_ID), [])
    assert.deepEqual(findingsOf(lintSpec({ commonEventCommands: [showHiddenMonster(0)] }), RULE_ID), [])
  })

  it('reports on the 2k engine too', () => {
    const diagnostics = findingsOf(
      lintSpec({ engine: '2k', troopCommands: [showHiddenMonster(0)] }),
      RULE_ID,
    )
    assert.equal(diagnostics.length, 1)
  })
})
