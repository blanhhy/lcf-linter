import { collectAssetReferences, type AssetReference } from '../../assets/collect.js'
import { getAssetIndex, resolveAsset, type GarbledName } from '../../assets/resolve.js'
import type { Project } from '../../model/project.js'
import type { Rule } from '../types.js'

export interface AssetUsage {
  total: number
  /** References the project's own directory satisfies. */
  project: number
  /** References the RTP satisfies under the project's own encoding. */
  rtp: AssetReference[]
  /** RTP files whose name bytes were written in another code page and read back in this one. */
  garbled: Array<{ reference: AssetReference; garbled: GarbledName }>
  /** References nothing on the disk or in the RTP satisfies. */
  missing: AssetReference[]
  /** Relative paths, which this package cannot resolve. */
  free: number
}

const cache = new WeakMap<Project, AssetUsage>()

/**
 * Classifies every asset reference once. A garbled name still is an RTP file: the
 * bytes spell a file the RTP ships, only the code page the project claims to use
 * is not the one the file was written in (rm200x-material-manager
 * src/core/rtpIndex.ts:47-54 relies on the same property).
 */
export function assetUsage(project: Project): AssetUsage {
  const cached = cache.get(project)
  if (cached !== undefined) return cached
  const index = getAssetIndex(project)
  const usage: AssetUsage = { total: 0, project: 0, rtp: [], garbled: [], missing: [], free: 0 }
  for (const reference of collectAssetReferences(project)) {
    usage.total++
    const resolution = resolveAsset(index, reference.kind, reference.name)
    switch (resolution.status) {
      case 'project':
        usage.project++
        break
      case 'rtp':
        usage.rtp.push(reference)
        break
      case 'garbled':
        usage.garbled.push({ reference, garbled: resolution.garbled })
        break
      case 'missing':
        usage.missing.push(reference)
        break
      case 'free':
        usage.free++
        break
    }
  }
  cache.set(project, usage)
  return usage
}

export const assetMissing: Rule = {
  id: 'assets/asset-missing',
  defaultSeverity: 'error',
  severityByRuntime: { easyrpg: 'warning' },
  check(project, context) {
    const consequence =
      context.runtime === 'easyrpg'
        ? 'this interpreter reports the missing file and continues'
        : 'the interpreter stops with an error when it opens the file'
    return assetUsage(project).missing.map((reference) => ({
      message: `${reference.where} references the ${reference.kind} asset "${reference.name}", which is neither in the project nor in the RTP (${reference.kind}/); ${consequence}`,
      location: reference.location,
    }))
  },
}

