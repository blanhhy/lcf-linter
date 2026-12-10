import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { defaultRecord, type EventCommand } from 'rpgrt'
import { createSuppression, parseDirective } from '../../src/analysis/diagnostic-suppression.js'
import { lintProject } from '../../src/lint.js'
import { loadProject } from '../../src/project/load.js'
import { writeSyntheticProject } from '../fixtures/synthetic-project.js'

const ASSET_RULE = 'assets/asset-missing'

function makeProjectDir(): string {
  return mkdtempSync(join(tmpdir(), 'lcflint-diag-'))
}

function command(code: number, string = '', parameters: number[] = [], indent = 0): EventCommand {
  return {
    ...(defaultRecord('EventCommand', '2k3') as unknown as EventCommand),
    code,
    indent,
    string,
    parameters,
  }
}

const comment = (text: string): EventCommand => command(12410, text)

const showPicture = (name: string): EventCommand =>
  command(11110, name, [1, 0, 0, 0, 0, 100, 100, 100, 100, 100, 0, 1, 0, 0])

function projectWithCommonEvent(commands: EventCommand[]): string {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, '2k3', (database) => {
    database.commonevents = [
      {
        ...(defaultRecord('CommonEvent', '2k3') as unknown as (typeof database.commonevents)[number]),
        id: 1,
        eventCommands: commands,
      },
    ]
  })
  return directory
}

function assetFindings(directory: string): Array<{ commandIndex?: number; severity: string }> {
  return lintProject(directory, { encoding: 'cp932', runtime: 'rpg_rt_2k3' })
    .diagnostics.filter((diagnostic) => diagnostic.ruleId === ASSET_RULE)
    .map((diagnostic) => ({ ...(diagnostic.location?.commandIndex === undefined ? {} : { commandIndex: diagnostic.location.commandIndex }), severity: diagnostic.severity }))
}

describe('parseDirective', () => {
  it('reads the three commands', () => {
    assert.deepEqual(parseDirective('@diag disable'), { command: 'disable' })
    assert.deepEqual(parseDirective('@diag enable'), { command: 'enable' })
    assert.deepEqual(parseDirective('@diag disable-next-line'), { command: 'disable-next-line' })
  })

  it('reads a comma separated id list after a colon', () => {
    assert.deepEqual(parseDirective('  @diag  disable : assets/asset-missing , commands/* '), {
      command: 'disable',
      patterns: ['assets/asset-missing', 'commands/*'],
    })
  })

  it('treats an empty list as every diagnostic', () => {
    assert.deepEqual(parseDirective('@diag disable:'), { command: 'disable' })
  })

  it('ignores ordinary comments', () => {
    assert.equal(parseDirective('do {'), undefined)
    assert.equal(parseDirective('@diag'), undefined)
    assert.equal(parseDirective('see @diag disable'), undefined)
  })
})

describe('@diag comments', () => {
  it('reports the asset when there is no directive', () => {
    const directory = projectWithCommonEvent([showPicture('ERROR_Out_Of_Memory')])
    assert.deepEqual(assetFindings(directory).map((finding) => finding.commandIndex), [0])
  })

  it('drops the diagnostics of the next line', () => {
    const directory = projectWithCommonEvent([
      comment('@diag disable-next-line: assets/asset-missing'),
      showPicture('ERROR_Out_Of_Memory'),
    ])
    assert.deepEqual(assetFindings(directory), [])
  })

  it('matches ids with a wildcard', () => {
    const directory = projectWithCommonEvent([
      comment('@diag disable-next-line: assets/*'),
      showPicture('ERROR_Out_Of_Memory'),
    ])
    assert.deepEqual(assetFindings(directory), [])
  })

  it('leaves other ids alone', () => {
    const directory = projectWithCommonEvent([
      comment('@diag disable-next-line: commands/*'),
      showPicture('ERROR_Out_Of_Memory'),
    ])
    assert.deepEqual(assetFindings(directory).map((finding) => finding.commandIndex), [1])
  })

  it('only reaches the next line', () => {
    const directory = projectWithCommonEvent([
      comment('@diag disable-next-line'),
      showPicture('ERROR_Out_Of_Memory'),
      showPicture('ERROR_Out_Of_Memory'),
    ])
    assert.deepEqual(assetFindings(directory).map((finding) => finding.commandIndex), [2])
  })

  it('keeps disabling until a matching enable', () => {
    const directory = projectWithCommonEvent([
      comment('@diag disable'),
      showPicture('ERROR_Out_Of_Memory'),
      showPicture('ERROR_Out_Of_Memory'),
      comment('@diag enable: assets/asset-missing'),
      showPicture('ERROR_Out_Of_Memory'),
    ])
    assert.deepEqual(assetFindings(directory).map((finding) => finding.commandIndex), [4])
  })

  it('re-enables everything on a bare enable', () => {
    const directory = projectWithCommonEvent([
      comment('@diag disable: assets/asset-missing'),
      showPicture('ERROR_Out_Of_Memory'),
      comment('@diag enable'),
      showPicture('ERROR_Out_Of_Memory'),
    ])
    assert.deepEqual(assetFindings(directory).map((finding) => finding.commandIndex), [3])
  })

  it('applies inside map event pages', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      map.events[0]!.pages[0]!.eventCommands = [
        comment('@diag disable-next-line: assets/asset-missing'),
        showPicture('ERROR_Out_Of_Memory'),
      ]
    })
    assert.deepEqual(assetFindings(directory), [])
  })

  it('does not hide a diagnostic that covers a whole page', () => {
    const directory = projectWithCommonEvent([comment('@diag disable'), showPicture('ERROR_Out_Of_Memory')])
    const project = loadProject(directory, { encoding: 'cp932' })
    const suppression = createSuppression(project)
    assert.equal(
      suppression({
        ruleId: 'reachability/dead-page',
        severity: 'hint',
        message: 'never activated',
        location: { file: 'RPG_RT.ldb', commonEventId: 1 },
      }),
      false,
    )
  })
})

