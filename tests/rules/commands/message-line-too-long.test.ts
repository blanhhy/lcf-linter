import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand, MapUnit } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-message-width-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

const RULE_ID = 'commands/message-line-too-long'

function message(text: string): EventCommand {
  return { code: 10110, indent: 0, string: text, parameters: [] }
}

function continuation(text: string): EventCommand {
  return { code: 20110, indent: 0, string: text, parameters: [] }
}

function face(name: string): EventCommand {
  return { code: 10130, indent: 0, string: name, parameters: [0, 0, 0] }
}

function setMapCommands(commands: EventCommand[]): (map: MapUnit) => void {
  return (map) => {
    const [page] = map.events[0]?.pages ?? []
    if (page === undefined) return
    page.eventCommands = commands
  }
}

function lintOnlyRule(directory: string) {
  return lintProject(directory, { encoding: 'cp932' }).diagnostics.filter((d) => d.ruleId === RULE_ID)
}

// Every control code consumes its syntax without width, except \\ which is
// displayed as one backslash and therefore takes one half-width cell.
const CONTROL_NOISE = '\\c[3]\\s[5]\\$\\!\\.\\|\\>\\<\\^\\_\\\\'

describe(RULE_ID, () => {
  it('accepts 50 half-width units and flags 51', () => {
    const ok = makeProjectDir()
    writeSyntheticProject(ok, '2k3', undefined, setMapCommands([message('a'.repeat(50))]))
    assert.deepEqual(lintOnlyRule(ok), [])

    const tooLong = makeProjectDir()
    writeSyntheticProject(tooLong, '2k3', undefined, setMapCommands([message('a'.repeat(51))]))
    const diagnostics = lintOnlyRule(tooLong)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'warning')
    assert.deepEqual(diagnostics[0]?.location, {
      file: 'Map0001.lmu',
      mapId: 1,
      eventId: 1,
      pageId: 1,
      commandIndex: 0,
    })
    assert.equal(
      diagnostics[0]?.message,
      'map #1 event #1 page #1 command #0: message line 1 is 51 half-width units long, over the 50-unit limit without a face graphic (extra characters are ignored)',
    )
  })

  it('accepts 25 full-width characters and flags 26', () => {
    const ok = makeProjectDir()
    writeSyntheticProject(ok, '2k', undefined, setMapCommands([message('あ'.repeat(25))]))
    assert.deepEqual(lintOnlyRule(ok), [])

    const tooLong = makeProjectDir()
    writeSyntheticProject(tooLong, '2k', undefined, setMapCommands([message('あ'.repeat(26))]))
    const diagnostics = lintOnlyRule(tooLong)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /is 52 half-width units long, over the 50-unit limit/)
  })

  it('does not count control codes, but counts the displayed backslash of \\\\', () => {
    const ok = makeProjectDir()
    writeSyntheticProject(ok, '2k3', undefined, setMapCommands([message(CONTROL_NOISE + 'a'.repeat(49))]))
    assert.deepEqual(lintOnlyRule(ok), [])

    const tooLong = makeProjectDir()
    writeSyntheticProject(tooLong, '2k3', undefined, setMapCommands([message(CONTROL_NOISE + 'a'.repeat(50))]))
    assert.equal(lintOnlyRule(tooLong).length, 1)
  })

  it('skips lines whose text is expanded by \\v[n] or \\n[n]', () => {
    for (const code of ['\\v[10]', '\\n[1]']) {
      const directory = makeProjectDir()
      writeSyntheticProject(directory, '2k3', undefined, setMapCommands([message('a'.repeat(60) + code)]))
      assert.deepEqual(lintOnlyRule(directory), [])
    }
  })

  it('uses the 38-unit limit only while a face graphic is shown', () => {
    const faceOff = makeProjectDir()
    writeSyntheticProject(faceOff, '2k3', undefined, setMapCommands([message('a'.repeat(39))]))
    assert.deepEqual(lintOnlyRule(faceOff), [])

    const faceOn = makeProjectDir()
    writeSyntheticProject(faceOn, '2k3', undefined, setMapCommands([face('Face1'), message('a'.repeat(39))]))
    const diagnostics = lintOnlyRule(faceOn)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 1)
    assert.match(diagnostics[0]?.message ?? '', /is 39 half-width units long, over the 38-unit limit with a face graphic/)

    const exactlyAtLimit = makeProjectDir()
    writeSyntheticProject(exactlyAtLimit, '2k3', undefined, setMapCommands([face('Face1'), message('a'.repeat(38))]))
    assert.deepEqual(lintOnlyRule(exactlyAtLimit), [])
  })

  it('turns the 38-unit limit off again when the face name is cleared', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(
      directory,
      '2k3',
      undefined,
      setMapCommands([face('Face1'), face(''), message('a'.repeat(39))]),
    )
    assert.deepEqual(lintOnlyRule(directory), [])
  })

  it('applies the face state in command order', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(
      directory,
      '2k3',
      undefined,
      setMapCommands([message('a'.repeat(39)), face('Face1'), message('a'.repeat(39))]),
    )
    const diagnostics = lintOnlyRule(directory)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 2)
  })

  it('treats a face on the right like a face on the left (still 38 units)', () => {
    const directory = makeProjectDir()
    const rightFace: EventCommand = { code: 10130, indent: 0, string: 'Face1', parameters: [0, 1, 0] }
    writeSyntheticProject(directory, '2k3', undefined, setMapCommands([rightFace, message('a'.repeat(39))]))
    const diagnostics = lintOnlyRule(directory)
    assert.equal(diagnostics.length, 1)
    assert.match(diagnostics[0]?.message ?? '', /over the 38-unit limit with a face graphic/)
  })

  it('ignores a face set in the branch that does not run', () => {
    const directory = makeProjectDir()
    const branch: EventCommand = { code: 12010, indent: 0, string: '', parameters: [0, 1, 0] }
    const otherwise: EventCommand = { code: 22010, indent: 0, string: '', parameters: [] }
    const endBranch: EventCommand = { code: 22011, indent: 0, string: '', parameters: [] }
    writeSyntheticProject(
      directory,
      '2k3',
      undefined,
      setMapCommands([
        branch,
        { ...face('Face1'), indent: 1 },
        otherwise,
        { ...message('a'.repeat(39)), indent: 1 },
        endBranch,
      ]),
    )
    assert.deepEqual(lintOnlyRule(directory), [])
  })

  it('keeps a face set before the branch for a message inside it', () => {
    const directory = makeProjectDir()
    const branch: EventCommand = { code: 12010, indent: 0, string: '', parameters: [0, 1, 0] }
    const otherwise: EventCommand = { code: 22010, indent: 0, string: '', parameters: [] }
    const endBranch: EventCommand = { code: 22011, indent: 0, string: '', parameters: [] }
    writeSyntheticProject(
      directory,
      '2k3',
      undefined,
      setMapCommands([face('Face1'), branch, otherwise, { ...message('a'.repeat(39)), indent: 1 }, endBranch]),
    )
    const diagnostics = lintOnlyRule(directory)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 3)
  })

  it('measures continuation lines and reports the offending line number', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(
      directory,
      '2k3',
      undefined,
      setMapCommands([message('short'), continuation('a'.repeat(51))]),
    )
    const diagnostics = lintOnlyRule(directory)
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.location?.commandIndex, 1)
    assert.match(diagnostics[0]?.message ?? '', /message line 2 is 51 half-width units long/)
  })

  it('walks map events and common events', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(
      directory,
      '2k3',
      (database) => {
        database.commonevents = [
          {
            id: 1,
            name: 'shared',
            trigger: 0,
            switchFlag: false,
            switchId: 1,
            eventCommands: [message('a'.repeat(51))],
          },
        ]
      },
      setMapCommands([message('a'.repeat(51))]),
    )
    const diagnostics = lintOnlyRule(directory)
    assert.equal(diagnostics.length, 2)
    assert.deepEqual(
      diagnostics.map((d) => d.location),
      [
        { file: 'Map0001.lmu', mapId: 1, eventId: 1, pageId: 1, commandIndex: 0 },
        { file: 'RPG_RT.ldb', commonEventId: 1, commandIndex: 0 },
      ],
    )
  })
})
