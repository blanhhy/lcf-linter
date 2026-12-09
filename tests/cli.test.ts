import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { writeSyntheticProject } from './fixtures/synthetic-project.js'

const CLI = fileURLToPath(new URL('../src/cli.js', import.meta.url))
const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-cli-'))
  created.push(directory)
  return directory
}

function runCli(args: string[]): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' })
  return { status: result.status, stdout: result.stdout, stderr: result.stderr }
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

describe('lcflint CLI', () => {
  it('exits 0 for a clean project', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory)
    const result = runCli([directory, '--encoding', '932'])
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.stdout, /engine 2k, runtime rpg_rt_2k, encoding cp932/)
  })

  it('exits 2 and emits JSON diagnostics for a corrupted LMU', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory)
    writeFileSync(join(directory, 'Map0001.lmu'), 'not an lmu file')
    const result = runCli([directory, '--encoding', '932', '--format', 'json'])
    assert.equal(result.status, 2, result.stderr)
    const report = JSON.parse(result.stdout) as { diagnostics: { ruleId: string }[] }
    assert.deepEqual(
      report.diagnostics.map((diagnostic) => diagnostic.ruleId),
      ['structure/load-failure'],
    )
  })

  it('exits 1 on usage failures', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory)
    assert.equal(runCli([]).status, 1)
    assert.equal(runCli([join(directory, 'missing')]).status, 1)
    const missingEncoding = runCli([directory])
    assert.equal(missingEncoding.status, 1)
    assert.match(missingEncoding.stderr, /missing --encoding/)
    assert.equal(runCli([directory, '--encoding', 'not-a-charset']).status, 1)
    assert.equal(runCli([directory, '--encoding', '932', '--profile', 'easyrpg']).status, 1)
    assert.equal(runCli([directory, '--encoding', '932', '--format', 'xml']).status, 1)
  })
})
