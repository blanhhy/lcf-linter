import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { CONFIG_FILE, lintProject, readConfig } from '../src/index.js'
import { writeSyntheticProject } from './fixtures/synthetic-project.js'

const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-config-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

/** A project whose one ShowMessage line is longer than the window fits. */
function longMessageProject(): string {
  const directory = makeProjectDir()
  writeSyntheticProject(directory, '2k', undefined, (map) => {
    const event = map.events[0]
    const page = event?.pages[0]
    if (page !== undefined) {
      page.eventCommands = [{ code: 10110, indent: 0, string: 'あ'.repeat(30), parameters: [] }]
    }
  })
  return directory
}

function writeConfigFile(directory: string, text: string): void {
  writeFileSync(join(directory, CONFIG_FILE), text)
}

describe('readConfig', () => {
  it('returns an empty config when the file is absent', () => {
    const directory = makeProjectDir()
    assert.deepEqual(readConfig(directory), {})
  })

  it('rejects unknown keys', () => {
    const directory = makeProjectDir()
    writeConfigFile(directory, '{"rules": {}}')
    assert.throws(() => readConfig(directory), /unknown key "rules"/)
  })

  it('rejects unknown rule ids', () => {
    const directory = makeProjectDir()
    writeConfigFile(directory, '{"disable": ["commands/nope"]}')
    assert.throws(() => readConfig(directory), /unknown rule id "commands\/nope"/)
  })

  it('rejects unknown severities', () => {
    const directory = makeProjectDir()
    writeConfigFile(directory, '{"severity": {"reachability/dead-page": "fatal"}}')
    assert.throws(() => readConfig(directory), /must be one of error, warning, hint, info/)
  })

  it('rejects malformed JSON', () => {
    const directory = makeProjectDir()
    writeConfigFile(directory, '{"disable": }')
    assert.throws(() => readConfig(directory), /^Error: invalid \.lcflint\.json:/)
  })
})

describe('lintProject config', () => {
  it('reports a long message line without a config', () => {
    const directory = longMessageProject()
    const diagnostics = lintProject(directory, { encoding: 'cp932' }).diagnostics
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.ruleId, 'commands/message-line-too-long')
  })

  it('drops disabled rules from the file', () => {
    const directory = longMessageProject()
    writeConfigFile(directory, '{"disable": ["commands/message-line-too-long"]}')
    assert.deepEqual(lintProject(directory, { encoding: 'cp932' }).diagnostics, [])
  })

  it('applies severity overrides from the file', () => {
    const directory = longMessageProject()
    writeConfigFile(directory, '{"severity": {"commands/message-line-too-long": "info"}}')
    const diagnostics = lintProject(directory, { encoding: 'cp932' }).diagnostics
    assert.equal(diagnostics.length, 1)
    assert.equal(diagnostics[0]?.severity, 'info')
  })

  it('lets option values win over the file', () => {
    const directory = longMessageProject()
    writeConfigFile(directory, '{"severity": {"commands/message-line-too-long": "info"}}')
    const diagnostics = lintProject(directory, {
      encoding: 'cp932',
      config: { severity: { 'commands/message-line-too-long': 'error' } },
    }).diagnostics
    assert.equal(diagnostics[0]?.severity, 'error')
  })

  it('skips the file when ignoreConfigFile is set', () => {
    const directory = longMessageProject()
    writeConfigFile(directory, '{"disable": ["commands/message-line-too-long"]}')
    assert.equal(
      lintProject(directory, { encoding: 'cp932', ignoreConfigFile: true }).diagnostics.length,
      1,
    )
  })

  it('returns the merged config it used', () => {
    const directory = longMessageProject()
    writeConfigFile(directory, '{"disable": ["commands/message-line-too-long"]}')
    const result = lintProject(directory, {
      encoding: 'cp932',
      config: { severity: { 'map/size-out-of-range': 'warning' } },
    })
    assert.deepEqual(result.config, {
      disable: ['commands/message-line-too-long'],
      severity: { 'map/size-out-of-range': 'warning' },
    })
  })
})
