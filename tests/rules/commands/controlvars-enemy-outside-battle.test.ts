import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { defaultRecord } from 'rpgrt'
import { command, findingsOf, lintSpec } from '../../matrix/harness.js'

const RULE_ID = 'commands/controlvars-enemy-outside-battle'

// 10220 layout: [variableId, rangeEnd, changeMode, ?, operand, slot, stat]
function controlVars(operand: number, slot = 0): ReturnType<typeof command> {
  return command(10220, [1, 1, 0, 0, operand, slot, 0])
}

describe(RULE_ID, () => {
  it('reports operand 8 in a map event', () => {
    const diagnostics = findingsOf(lintSpec({ mapCommands: [controlVars(8)] }), RULE_ID)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'warning')
    assert.deepEqual(diagnostics[0]?.location, {
      file: 'Map0001.lmu',
      mapId: 1,
      eventId: 1,
      pageId: 1,
      commandIndex: 0,
    })
    assert.match(diagnostics[0]?.message ?? '', /operand 8 \(Enemies, Battle Events Only\) in a map event/)
  })

  it('reports operand 8 in a common event reached from a map event', () => {
    const diagnostics = findingsOf(
      lintSpec({
        mapCommands: [command(1005, [1])],
        commonEventCommands: [controlVars(8)],
      }),
      RULE_ID,
    )
    assert.equal(diagnostics.length, 1)
    assert.deepEqual(diagnostics[0]?.location, { file: 'RPG_RT.ldb', commonEventId: 1, commandIndex: 0 })
  })

  it('reports operand 8 in a common event reached from a map event through another common event', () => {
    const diagnostics = findingsOf(
      lintSpec({
        mapCommands: [command(1005, [1])],
        commonEventCommands: [command(1005, [3])],
        database: (database) => {
          database.commonevents.push({
            ...defaultRecord('CommonEvent', '2k3'),
            id: 3,
            name: 'nested',
            trigger: 5,
            switchFlag: false,
            switchId: 1,
            eventCommands: [controlVars(8)],
          })
        },
      }),
      RULE_ID,
    )
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commonEventId, 3)
  })

  it('does not report operand 8 in a common event reached only from a troop page', () => {
    const diagnostics = findingsOf(
      lintSpec({
        commonEventCommands: [controlVars(8)],
        troopCommands: [command(1005, [1])],
      }),
      RULE_ID,
    )
    assert.deepEqual(diagnostics, [])
  })

  it('reports operand 8 in a parallel common event that nothing calls', () => {
    const diagnostics = findingsOf(
      lintSpec({
        commonEventCommands: [controlVars(8)],
        database: (database) => {
          const commonEvent = database.commonevents[0]
          if (commonEvent !== undefined) commonEvent.trigger = 4
        },
      }),
      RULE_ID,
    )
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /a common event that can run outside battle/)
  })

  it('does not report an unreferenced call-only common event', () => {
    assert.deepEqual(findingsOf(lintSpec({ commonEventCommands: [controlVars(8)] }), RULE_ID), [])
  })

  it('does not report operand 5 (Actor)', () => {
    assert.deepEqual(findingsOf(lintSpec({ mapCommands: [controlVars(5)] }), RULE_ID), [])
  })

  it('reports operand 8 on the 2k engine too', () => {
    const diagnostics = findingsOf(lintSpec({ engine: '2k', mapCommands: [controlVars(8)] }), RULE_ID)
    assert.equal(diagnostics.length, 1)
  })
})
