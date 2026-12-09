import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import type { EventCommand } from 'rpgrt'
import { lintProject } from '../../../src/index.js'
import { writeSyntheticProject } from '../../fixtures/synthetic-project.js'

const created: string[] = []
const RULE_ID = 'assets/asset-missing'

function makeProjectDir(engine: '2k' | '2k3' = '2k3'): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-assets-'))
  created.push(directory)
  writeSyntheticProject(directory, engine)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

function pictureCommand(name: string): EventCommand {
  return { code: 11110, indent: 0, string: name, parameters: [1, 0, 120, 80, 0, 100, 0, 0, 100, 100, 100, 100, 0] }
}

function withPicture(name: string): (map: import('rpgrt').MapUnit) => void {
  return (map) => {
    const page = map.events[0]?.pages[0]
    if (page === undefined) return
    page.eventCommands = [pictureCommand(name)]
  }
}

function ourFindings(directory: string, runtime: 'rpg_rt_2k' | 'rpg_rt_2k3' | 'easyrpg' | 'maniacs') {
  return lintProject(directory, { encoding: 'cp932', runtime }).diagnostics.filter(
    (diagnostic) => diagnostic.ruleId === RULE_ID,
  )
}

describe(RULE_ID, () => {
  it('stays silent when the picture is in the project', () => {
    const directory = makeProjectDir()
    mkdirSync(join(directory, 'Picture'))
    writeFileSync(join(directory, 'Picture', 'hero.png'), '')
    writeSyntheticProject(directory, '2k3', undefined, withPicture('hero'))
    assert.deepEqual(ourFindings(directory, 'rpg_rt_2k3'), [])
  })

  it('matches the file name without the extension and without case', () => {
    const directory = makeProjectDir()
    mkdirSync(join(directory, 'Picture'))
    writeFileSync(join(directory, 'Picture', 'Hero.PNG'), '')
    writeSyntheticProject(directory, '2k3', undefined, withPicture('hero'))
    assert.deepEqual(ourFindings(directory, 'rpg_rt_2k3'), [])
  })

  it('reports a missing picture as an error under the original interpreter', () => {
    const directory = makeProjectDir()
    const findings = ourFindings(
      (writeSyntheticProject(directory, '2k3', undefined, withPicture('ghost')), directory),
      'rpg_rt_2k3',
    )
    assert.equal(findings.length, 1)
    assert.equal(findings[0]?.severity, 'error')
    assert.equal(
      findings[0]?.message,
      'command 11110 ShowPicture references the Picture asset "ghost", which is neither in the project nor in the RTP (Picture/); the interpreter stops with an error when it opens the file',
    )
  })

  it('only warns under EasyRPG', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, withPicture('ghost'))
    const findings = ourFindings(directory, 'easyrpg')
    assert.equal(findings.length, 1)
    assert.equal(findings[0]?.severity, 'warning')
    assert.match(findings[0]?.message ?? '', /this interpreter reports the missing file and continues$/)
  })

  it('accepts a name that ships with the RTP', () => {
    const directory = makeProjectDir('2k')
    writeSyntheticProject(directory, '2k', undefined, withPicture('Cloud'))
    assert.deepEqual(ourFindings(directory, 'rpg_rt_2k'), [])
  })

  it('checks database fields too', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', (database) => {
      const [actor] = database.actors
      if (actor !== undefined) actor.faceName = 'nobody'
    })
    const findings = ourFindings(directory, 'rpg_rt_2k3')
    assert.equal(findings.length, 1)
    assert.match(findings[0]?.message ?? '', /^actor #1 faceName references the FaceSet asset "nobody"/)
  })

  it('treats an empty string as no reference', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3', undefined, withPicture(''))
    assert.deepEqual(ourFindings(directory, 'rpg_rt_2k3'), [])
  })

  it('accepts the localized RTP file names', () => {
    const directory = makeProjectDir('2k3')
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const page = map.events[0]?.pages[0]
      if (page === undefined) return
      // "ダメージ1" is the Japanese name of the RTP sound "Damage1"; the 2003 RTP
      // maps them in rtp-mapping.json (column "ja").
      page.eventCommands = [{ code: 11550, indent: 0, string: 'ダメージ1', parameters: [100, 100, 50] }]
    })
    assert.deepEqual(ourFindings(directory, 'rpg_rt_2k3'), [])
  })

  it('treats the (OFF) sentinel as no reference', () => {
    const directory = makeProjectDir('2k3')
    writeSyntheticProject(directory, '2k3', undefined, (map) => {
      const page = map.events[0]?.pages[0]
      if (page === undefined) return
      page.eventCommands = [{ code: 11510, indent: 0, string: '(OFF)', parameters: [] }]
    })
    assert.deepEqual(ourFindings(directory, 'rpg_rt_2k3'), [])
  })

  it('treats a name whose bytes are in another code page as an RTP file, one warning per project', () => {
    // "ダメージ1" is the RTP sound "Damage1" in Shift_JIS. Their bytes read as GBK
    // spell 僟儊乕僕1, which is what a translated project that never re-encoded the
    // asset names asks the file system for (rmm gbkConvert.ts:12).
    const directory = makeProjectDir('2k3')
    writeSyntheticProject(
      directory,
      '2k3',
      undefined,
      (map) => {
        const page = map.events[0]?.pages[0]
        if (page === undefined) return
        page.eventCommands = [{ code: 11550, indent: 0, string: '僟儊乕僕1', parameters: [100, 100, 50] }]
      },
      undefined,
      'cp936',
    )
    const diagnostics = lintProject(directory, { encoding: 'cp936', runtime: 'rpg_rt_2k3' }).diagnostics
    assert.deepEqual(
      diagnostics.filter((diagnostic) => diagnostic.ruleId === RULE_ID),
      [],
    )
    const codepage = diagnostics.filter((diagnostic) => diagnostic.ruleId === 'assets/rtp-codepage')
    assert.equal(codepage.length, 1)
    assert.equal(codepage[0]?.severity, 'warning')
    assert.equal(
      codepage[0]?.message,
      '1 asset references name RTP files whose bytes belong to another code page, for example the Sound "僟儊乕僕1" is "ダメージ1" read as cp932 instead of cp936; the runtime asks for the garbled name and does not find the file, so those files fail to open',
    )
    const dependency = diagnostics.filter((diagnostic) => diagnostic.ruleId === 'assets/rtp-dependency')
    assert.equal(dependency.length, 1)
    assert.equal(dependency[0]?.severity, 'info')
    assert.match(dependency[0]?.message ?? '', /^the project depends on the RTP: 1 of \d+ asset references/)
  })
})


