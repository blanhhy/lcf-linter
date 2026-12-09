import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-blocks-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

const RULE_ID = 'blocks/mismatched-closer'

function command(code: number, indent = 0, parameters: number[] = []): EventCommand {
  return { code, indent, string: '', parameters }
}

function mismatchedFor(diagnostics: ReturnType<typeof lintProject>['diagnostics']) {
  return diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID)
}

function withPage(engine: '2k' | '2k3', commands: EventCommand[]) {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, engine, undefined, (map) => {
    const [page] = map.events[0]?.pages ?? []
    if (page === undefined) return
    page.eventCommands = commands
  })
  return mismatchedFor(lintProject(directory, { encoding: 'cp932' }).diagnostics)
}

describe(RULE_ID, () => {
  it('reports nothing for properly nested blocks in a map page and a common event', () => {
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
            eventCommands: [command(12210), command(10110, 1), command(22210)],
          },
        ]
      },
      (map) => {
        const [page] = map.events[0]?.pages ?? []
        if (page === undefined) return
        page.eventCommands = [
          command(10140, 0, [2]),
          command(20140, 0, [0]),
          command(10110, 1),
          command(20140, 0, [1]),
          command(10110, 1),
          command(20141),
          command(12010),
          command(22010),
          command(10110, 1),
          command(22011),
          command(12210),
          command(10110, 1),
          command(22210),
        ]
      },
    )
    assert.deepEqual(mismatchedFor(lintProject(directory, { encoding: 'cp932' }).diagnostics), [])
  })

  it('flags a conditional closed by a loop end', () => {
    const diagnostics = withPage('2k3', [command(12010), command(22210)])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'warning')
    assert.deepEqual(diagnostics[0]?.location, { file: 'Map0001.lmu', mapId: 1, eventId: 1, pageId: 1, commandIndex: 1 })
    assert.equal(
      diagnostics[0]?.message,
      'map #1 event #1 page #1 command #1: closer 22210 (loop block) does not match the innermost open block: conditional opener 12010 at command #0',
    )
  })

  it('flags an else separator whose opener is a loop', () => {
    const diagnostics = withPage('2k', [command(12210), command(22010)])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'hint')
    assert.equal(diagnostics[0]?.location?.commandIndex, 1)
    assert.equal(
      diagnostics[0]?.message,
      'map #1 event #1 page #1 command #1: separator 22010 (conditional block) does not match the innermost open block: loop opener 12210 at command #0 (editor convention)',
    )
  })

  it('flags a choice separator whose opener is a conditional', () => {
    const diagnostics = withPage('2k3', [command(12010), command(20140, 0, [0])])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'hint')
    assert.equal(
      diagnostics[0]?.message,
      'map #1 event #1 page #1 command #1: separator 20140 (choice block) does not match the innermost open block: conditional opener 12010 at command #0 (editor convention)',
    )
  })

  it('flags a battle-branch end inside a conditional', () => {
    const diagnostics = withPage('2k3', [command(12010), command(23311)])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'warning')
    assert.equal(
      diagnostics[0]?.message,
      'map #1 event #1 page #1 command #1: closer 23311 (battle-conditional block) does not match the innermost open block: conditional opener 12010 at command #0',
    )
  })

  it('flags a conditional closer that sits outside its own block', () => {
    const diagnostics = withPage('2k3', [command(12010), command(12010, 1), command(22011)])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'hint')
    assert.equal(diagnostics[0]?.location?.commandIndex, 2)
    assert.equal(
      diagnostics[0]?.message,
      'map #1 event #1 page #1 command #2: closer 22011 (conditional block) is at indent 0, but the block it pairs with (opener 12010 at command #1) is at indent 1; the closer lies outside its own block (editor convention)',
    )
  })

  it('warns for a loop end that cannot find its loop at the same indent', () => {
    const diagnostics = withPage('2k', [command(12210), command(12210, 1), command(22210)])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'warning')
    assert.equal(
      diagnostics[0]?.message,
      'map #1 event #1 page #1 command #2: closer 22210 (loop block) is at indent 0, but the block it pairs with (opener 12210 at command #1) is at indent 1; the closer lies outside its own block',
    )
  })

  it('flags a separator that sits outside its own block', () => {
    const diagnostics = withPage('2k3', [command(12010), command(12010, 1), command(22010)])
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'hint')
    assert.equal(
      diagnostics[0]?.message,
      'map #1 event #1 page #1 command #2: separator 22010 (conditional block) is at indent 0, but the block it pairs with (opener 12010 at command #1) is at indent 1; the separator lies outside its own block (editor convention)',
    )
  })

  it('accepts a lenient shop block that has its branch and closer', () => {
    assert.deepEqual(
      withPage('2k3', [
        command(10720),
        command(20720),
        command(10110, 1),
        command(20722),
        command(10710),
        command(10110),
        command(10730),
        command(10110),
      ]),
      [],
    )
  })

  it('ignores a closer with no opener at all, which blocks/unpaired-closer owns', () => {
    assert.deepEqual(withPage('2k', [command(22011), command(10110)]), [])
  })

  it('reports in common events as well as map pages', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k', (database) => {
      database.commonevents = [
        {
          id: 1,
          name: 'shared',
          trigger: 1,
          switchFlag: false,
          switchId: 1,
          eventCommands: [command(12010), command(22210)],
        },
      ]
    })
    const diagnostics = mismatchedFor(lintProject(directory, { encoding: 'cp932' }).diagnostics)
    assert.equal(diagnostics.length, 1)
    assert.deepEqual(diagnostics[0]?.location, { file: 'RPG_RT.ldb', commonEventId: 1, commandIndex: 1 })
    assert.equal(
      diagnostics[0]?.message,
      'common event #1 command #1: closer 22210 (loop block) does not match the innermost open block: conditional opener 12010 at command #0',
    )
  })
})
