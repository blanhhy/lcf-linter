import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { decodeDatabase, decodeMapUnit, encodeDatabase, encodeMapUnit } from 'rpgrt'
import { createTranscoder } from 'rpgrt/encoding'
import { loadProject, normalizeEncoding } from '../../src/project/load.js'
import { writeSyntheticProject } from '../fixtures/synthetic-project.js'

const created: string[] = []

function makeProjectDir(): string {
  const directory = mkdtempSync(join(tmpdir(), 'lcflint-load-'))
  created.push(directory)
  return directory
}

after(() => {
  for (const directory of created) rmSync(directory, { recursive: true, force: true })
})

describe('normalizeEncoding', () => {
  it('accepts code page numbers', () => {
    assert.equal(normalizeEncoding('932'), 'cp932')
    assert.equal(normalizeEncoding(' 936 '), 'cp936')
  })

  it('maps UTF-8 code page 65001 to the iconv-lite alias', () => {
    // iconv-lite has no cp65001, but EasyRPG writes exactly this in RPG_RT.ini.
    assert.equal(normalizeEncoding('65001'), 'utf8')
    assert.equal(normalizeEncoding('CP65001'), 'utf8')
  })

  it('passes iconv-lite names through', () => {
    assert.equal(normalizeEncoding('shift_jis'), 'shift_jis')
    assert.equal(normalizeEncoding('UTF-8'), 'utf-8')
  })

  it('rejects an empty name', () => {
    assert.throws(() => normalizeEncoding('  '), /must not be empty/)
  })
})

describe('loadProject encoding', () => {
  it('decodes the project with the encoding the caller picked', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory, '2k3')

    // Rewrite both files as UTF-8 to prove the option is what drives decoding.
    const fromSjis = createTranscoder('cp932')
    const toUtf8 = new TextEncoder()

    const ldbPath = join(directory, 'RPG_RT.ldb')
    const database = decodeDatabase(new Uint8Array(readFileSync(ldbPath)), {
      engine: '2k3',
      transcoder: fromSjis,
    })
    writeFileSync(
      ldbPath,
      encodeDatabase(database, {
        engine: '2k3',
        transcoder: { decode: (bytes) => new TextDecoder().decode(bytes), encode: (text) => toUtf8.encode(text) },
      }),
    )

    const mapPath = join(directory, 'Map0001.lmu')
    const mapUnit = decodeMapUnit(new Uint8Array(readFileSync(mapPath)), {
      engine: '2k3',
      transcoder: fromSjis,
    })
    writeFileSync(
      mapPath,
      encodeMapUnit(mapUnit, {
        engine: '2k3',
        transcoder: { decode: (bytes) => new TextDecoder().decode(bytes), encode: (text) => toUtf8.encode(text) },
      }),
    )

    const project = loadProject(directory, { encoding: '65001' })
    assert.equal(project.encoding, 'utf8')
    const message = project.maps[0]?.unit.events[0]?.pages[0]?.eventCommands[0]?.string
    assert.equal(message, 'こんにちは')
  })

  it('throws for an encoding iconv-lite does not know', () => {
    const directory = makeProjectDir()
    writeSyntheticProject(directory)
    assert.throws(() => loadProject(directory, { encoding: 'not-a-charset' }), /unknown encoding/)
  })
})
