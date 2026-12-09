import type { Database, Transcoder } from 'rpgrt'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { decodeDatabase, decodeMapUnit, decodeSave, decodeTreeMap } from 'rpgrt'
import { canonicalEncodingName, createTranscoder, isKnownEncoding } from 'rpgrt/encoding'
import type { Engine, LayoutMismatch, LoadedMap, LoadedSave, LoadFailure, Project } from '../model/project.js'
import { normalizeDatabaseLayout } from './layout.js'
import { findLayoutMismatch } from './layout-mismatch.js'

const SAVE_FILE_PATTERN = /^Save\d+\.lsd$/i

export interface LoadOptions {
  /**
   * Encoding used to decode every text field. Required: this package does no
   * encoding detection, because the caller (a terminal tool, a GUI) already has
   * to decide which code page the game was written in.
   *
   * Accepts a code page number ("932"), an iconv-lite name ("shift_jis"), or an
   * EasyRPG [EasyRPG] Encoding value ("65001"). UTF-8 code page 65001 is mapped
   * to "utf8" because iconv-lite has no cp65001 alias.
   */
  encoding: string
  /** Forces the engine used to decode; normally detected from the database. */
  engine?: Engine
}

/** Turns a user-supplied code page or encoding name into an iconv-lite name. */
export function normalizeEncoding(name: string): string {
  const trimmed = name.trim()
  if (trimmed === '') throw new Error('encoding must not be empty')
  const codePage = /^\d+$/.test(trimmed) ? `cp${trimmed}` : trimmed.toLowerCase()
  // EasyRPG writes 65001 for UTF-8; iconv-lite only knows the names "utf8"/"utf-8".
  if (codePage === 'cp65001' || codePage === '65001') return 'utf8'
  return codePage
}

/**
 * rpgrt's createTranscoder treats "utf8" as a single-byte table (its one-byte
 * probe succeeds on the first 0x80), so it cannot encode CJK text. Decode UTF-8
 * with the platform codec instead; nothing else here is UTF-8 specific.
 */
function createFileTranscoder(encoding: string): Transcoder {
  if (encoding === 'utf8' || encoding === 'utf-8') {
    const decoder = new TextDecoder('utf-8')
    const encoder = new TextEncoder()
    return { decode: (bytes) => decoder.decode(bytes), encode: (text) => encoder.encode(text) }
  }
  return createTranscoder(encoding)
}

export function mapFileName(mapId: number): string {
  return `Map${String(mapId).padStart(4, '0')}.lmu`
}

export function detectEngine(database: Database): Engine {
  return database.system.ldbId === 2003 || database.classes.length > 0 ? '2k3' : '2k'
}

/**
 * The raw [RPG_RT] FullPackageFlag value, or undefined when the file or the key is
 * absent. RPG_RT (both engines) only tests whether the value is non-empty, and uses
 * it for one thing: suppressing the startup warning about a missing
 * RuntimePackagePath (rpg2003.exe 0x474648, rpg2000.exe 0x45ef84; the callers branch on
 * the first character of the value). Asset lookups still fall back to the RTP. EasyRPG
 * reads the flag as `no_rtp_warnings` and requires the exact value "1"
 * (EasyRPG-Player src/player.cpp:771, src/filefinder_rtp.h:57-59).
 */
export function readFullPackageFlag(directory: string): string | undefined {
  let text: string
  try {
    text = readFileSync(join(directory, 'RPG_RT.ini'), 'latin1')
  } catch {
    return undefined
  }
  let section = ''
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (line === '' || line.startsWith(';') || line.startsWith('#')) continue
    if (line.startsWith('[') && line.endsWith(']')) {
      section = line.slice(1, -1).trim().toLowerCase()
      continue
    }
    const equals = line.indexOf('=')
    if (equals < 0 || section !== 'rpg_rt') continue
    const key = line.slice(0, equals).trim().toLowerCase()
    if (key !== 'fullpackageflag') continue
    return line.slice(equals + 1).trim()
  }
  return undefined
}

export function loadProject(directory: string, options: LoadOptions): Project {
  const encoding = normalizeEncoding(options.encoding)
  if (!isKnownEncoding(encoding) && encoding !== 'utf8') {
    throw new Error(`unknown encoding: ${JSON.stringify(options.encoding)}`)
  }
  const loadFailures: LoadFailure[] = []
  const transcoder = createFileTranscoder(encoding)
  const load = <T>(fileName: string, decode: (bytes: Uint8Array) => T): T | undefined =>
    loadFile(directory, fileName, loadFailures, decode)

  const probeEngine: Engine = options.engine ?? '2k'
  let engine = probeEngine
  let layoutMismatch: LayoutMismatch | undefined
  let database = load('RPG_RT.ldb', (bytes) => decodeDatabase(bytes, { engine: probeEngine, transcoder }))
  if (database !== undefined && options.engine === undefined) {
    layoutMismatch = findLayoutMismatch(database)
    engine = detectEngine(database)
    if (engine !== probeEngine) {
      database = load('RPG_RT.ldb', (bytes) => decodeDatabase(bytes, { engine, transcoder }))
    }
  }
  if (database !== undefined) normalizeDatabaseLayout(database, engine)

  const treeMap = load('RPG_RT.lmt', (bytes) => decodeTreeMap(bytes, { engine, transcoder }))
  const maps: LoadedMap[] = []
  for (const info of treeMap?.maps ?? []) {
    if (!Number.isInteger(info.id) || info.id <= 0) continue
    const fileName = mapFileName(info.id)
    const unit = load(fileName, (bytes) => decodeMapUnit(bytes, { engine, transcoder }))
    if (unit !== undefined) maps.push({ fileName, mapId: info.id, unit })
  }

  const saves: LoadedSave[] = []
  for (const fileName of listSaveFiles(directory)) {
    const save = load(fileName, (bytes) => decodeSave(bytes, { engine, transcoder }))
    if (save !== undefined) saves.push({ fileName, save })
  }

  const fullPackageFlag = readFullPackageFlag(directory)
  return {
    directory,
    engine,
    encoding: canonicalEncodingName(encoding),
    database,
    ...(fullPackageFlag === undefined ? {} : { fullPackageFlag }),
    ...(layoutMismatch === undefined ? {} : { layoutMismatch }),
    treeMap,
    maps,
    saves,
    loadFailures,
  }
}

function listSaveFiles(directory: string): string[] {
  return readdirSync(directory)
    .filter((name) => SAVE_FILE_PATTERN.test(name))
    .sort()
}

function loadFile<T>(
  directory: string,
  fileName: string,
  loadFailures: LoadFailure[],
  decode: (bytes: Uint8Array) => T,
): T | undefined {
  const path = join(directory, fileName)
  if (!existsSync(path)) {
    loadFailures.push({ fileName, message: 'file not found' })
    return undefined
  }
  try {
    return decode(readFileSync(path))
  } catch (error) {
    loadFailures.push({ fileName, message: error instanceof Error ? error.message : String(error) })
    return undefined
  }
}
