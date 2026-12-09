import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { RTP_ASSET_NAMES } from '../data/rtp-assets.js'
import type { Project } from '../model/project.js'
import { mojibakeVariants, type MojibakeVariant } from './encoding.js'
import { ASSET_KINDS, type AssetKind } from './kinds.js'

/** A name that only exists in the RTP once its bytes are read with another code page. */
export interface GarbledName extends MojibakeVariant {
  /** The RTP name the bytes really spell. */
  canonical: string
}

export interface AssetIndex {
  /** Lowercased basenames without extension, per asset directory. */
  project: Map<AssetKind, Set<string>>
  /** Lowercased names shipped with either RTP; a hit means the file is not missing. */
  rtp: Map<AssetKind, Set<string>>
  /** Lowercased garbled names, per asset directory, with the name they stand for. */
  garbled: Map<AssetKind, Map<string, GarbledName>>
}

function basename(fileName: string): string {
  const dot = fileName.lastIndexOf('.')
  return (dot > 0 ? fileName.slice(0, dot) : fileName).toLowerCase()
}

function readDirectory(directory: string, kind: AssetKind): Set<string> {
  const names = new Set<string>()
  let entries: string[]
  try {
    entries = readdirSync(join(directory, kind))
  } catch {
    return names
  }
  for (const entry of entries) names.add(basename(entry))
  return names
}

const rtpNames = new Map<AssetKind, Set<string>>()
for (const kind of ASSET_KINDS) {
  const names = new Set<string>()
  for (const rtp of Object.values(RTP_ASSET_NAMES)) {
    for (const name of rtp[kind] ?? []) names.add(name.toLowerCase())
  }
  rtpNames.set(kind, names)
}

/** Cached per code page, because building the garbled index walks the whole RTP. */
const garbledCache = new Map<string, Map<AssetKind, Map<string, GarbledName>>>()

function garbledNames(reading: string): Map<AssetKind, Map<string, GarbledName>> {
  const cached = garbledCache.get(reading)
  if (cached !== undefined) return cached
  const index = new Map<AssetKind, Map<string, GarbledName>>()
  for (const kind of ASSET_KINDS) {
    const byGarbled = new Map<string, GarbledName>()
    for (const rtp of Object.values(RTP_ASSET_NAMES)) {
      for (const name of rtp[kind] ?? []) {
        for (const variant of mojibakeVariants(name, reading)) {
          const key = variant.text.toLowerCase()
          if (!byGarbled.has(key)) byGarbled.set(key, { ...variant, canonical: name })
        }
      }
    }
    index.set(kind, byGarbled)
  }
  garbledCache.set(reading, index)
  return index
}

const cache = new WeakMap<Project, AssetIndex>()

export function getAssetIndex(project: Project): AssetIndex {
  const cached = cache.get(project)
  if (cached !== undefined) return cached
  const projectNames = new Map<AssetKind, Set<string>>()
  for (const kind of ASSET_KINDS) projectNames.set(kind, readDirectory(project.directory, kind))
  const index: AssetIndex = {
    project: projectNames,
    rtp: rtpNames,
    garbled: garbledNames(project.encoding),
  }
  cache.set(project, index)
  return index
}

export type AssetResolution =
  | { status: 'project' | 'rtp' | 'free' }
  | { status: 'garbled'; garbled: GarbledName }
  | { status: 'missing' }

export function resolveAsset(index: AssetIndex, kind: AssetKind, name: string): AssetResolution {
  // A name with a separator is a relative path into the project, not a directory entry;
  // every interpreter resolves it against its own type directory, which is not a fact
  // the LCF records. Treat it as free so it is never reported as missing.
  if (name.includes('/') || name.includes('\\')) return { status: 'free' }
  const key = name.toLowerCase()
  if (index.project.get(kind)?.has(key) === true) return { status: 'project' }
  if (index.rtp.get(kind)?.has(key) === true) return { status: 'rtp' }
  const garbled = index.garbled.get(kind)?.get(key)
  if (garbled !== undefined) return { status: 'garbled', garbled }
  return { status: 'missing' }
}
