import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { MapUnit } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'
import type { RuntimeId } from '../../../src/runtimes/index.js'

const created: string[] = []
const RULE_ID = 'assets/full-package-flag'

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function makeProject(picture: string, flag?: string): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-fullpackage-'))
  created.push(directory)
  writeSyntheticProject(directory, '2k3', undefined, (map: MapUnit) => {
    const page = map.events[0]?.pages[0]
    if (page === undefined) return
    page.eventCommands = [
      { code: 11110, indent: 0, string: picture, parameters: [1, 0, 120, 80, 0, 100, 0, 0, 100, 100, 100, 100, 0] },
    ]
  })
  if (flag !== undefined) writeFileSync(join(directory, 'RPG_RT.ini'), `[RPG_RT]\r\nFullPackageFlag=${flag}\r\n`)
  return directory
}

function findings(directory: string, runtime: RuntimeId = 'rpg_rt_2k3') {
  return lintProject(directory, { encoding: 'cp932', runtime }).diagnostics.filter(
    (diagnostic) => diagnostic.ruleId === RULE_ID,
  )
}

describe(RULE_ID, () => {
  it('reports a game that promises to ship every asset but needs the RTP', () => {
    const result = findings(makeProject('Cloud', '1'))
    assert.equal(result.length, 1)
    assert.equal(result[0]?.severity, 'hint')
    assert.equal(
      result[0]?.message,
      'RPG_RT.ini declares [RPG_RT] FullPackageFlag=1, which promises that the game ships every asset it uses, but 1 asset references resolve to files only the RTP ships (Picture); rpg2003.exe only tests that the value is not empty and uses it to silence the startup warning about a missing RuntimePackagePath, while asset lookups still fall back to the RTP',
    )
  })

  it('names the 2k binary when judged under the 2k runtime', () => {
    const result = findings(makeProject('Cloud', '1'), 'rpg_rt_2k')
    assert.equal(result.length, 1)
    assert.match(result[0]?.message ?? '', /rpg2000\.exe only tests that the value is not empty/)
  })

  it('needs the exact value 1 under EasyRPG', () => {
    assert.equal(findings(makeProject('Cloud', '1'), 'easyrpg').length, 1)
    assert.deepEqual(findings(makeProject('Cloud', 'yes'), 'easyrpg'), [])
    assert.deepEqual(findings(makeProject('Cloud', '0'), 'easyrpg'), [])
  })

  it('treats any non-empty value as the flag under RPG_RT', () => {
    assert.equal(findings(makeProject('Cloud', '0'), 'rpg_rt_2k3').length, 1)
    assert.equal(findings(makeProject('Cloud', 'yes'), 'rpg_rt_2k3').length, 1)
    assert.deepEqual(findings(makeProject('Cloud', ''), 'rpg_rt_2k3'), [])
  })

  it('stays silent when the flag matches the assets', () => {
    // "ghost" is missing rather than an RTP file, so the promise is not contradicted here.
    assert.deepEqual(findings(makeProject('ghost', '1')), [])
  })

  it('stays silent without the flag', () => {
    assert.deepEqual(findings(makeProject('Cloud')), [])
  })
})
