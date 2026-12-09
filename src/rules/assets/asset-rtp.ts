import type { Rule } from '../types.js'
import { assetUsage } from './asset-missing.js'

function listKinds(kinds: string[]): string {
  const unique = [...new Set(kinds)].sort()
  return unique.length === 0 ? 'unnamed kinds' : unique.join(', ')
}

export const assetRtpDependency: Rule = {
  id: 'assets/rtp-dependency',
  defaultSeverity: 'info',
  check(project) {
    const usage = assetUsage(project)
    const fromRtp = usage.rtp.length + usage.garbled.length
    if (fromRtp === 0) return []
    const kinds = listKinds([
      ...usage.rtp.map((reference) => reference.kind),
      ...usage.garbled.map((entry) => entry.reference.kind),
    ])
    return [
      {
        message: `the project depends on the RTP: ${fromRtp} of ${usage.total} asset references resolve to files only the RTP ships (${kinds}); the RTP must be installed for them to load`,
      },
    ]
  },
}

export const assetFullPackageFlag: Rule = {
  id: 'assets/full-package-flag',
  defaultSeverity: 'hint',
  check(project, context) {
    const declared = project.fullPackageFlag
    if (declared === undefined) return []
    const honoured = context.runtime === 'easyrpg' ? declared === '1' : declared !== ''
    if (!honoured) return []
    const usage = assetUsage(project)
    const fromRtp = usage.rtp.length + usage.garbled.length
    if (fromRtp === 0) return []
    const kinds = listKinds([
      ...usage.rtp.map((reference) => reference.kind),
      ...usage.garbled.map((entry) => entry.reference.kind),
    ])
    const meaning =
      context.runtime === 'easyrpg'
        ? `this runtime treats the flag as a promise that silences the RTP warning, and still reports the game as needing the RTP`
        : `${context.runtime === 'rpg_rt_2k' ? 'rpg2000' : 'rpg2003'}.exe only tests that the value is not empty and uses it to silence the startup warning about a missing RuntimePackagePath, while asset lookups still fall back to the RTP`
    return [
      {
        message: `RPG_RT.ini declares [RPG_RT] FullPackageFlag=${declared}, which promises that the game ships every asset it uses, but ${fromRtp} asset references resolve to files only the RTP ships (${kinds}); ${meaning}`,
      },
    ]
  },
}

export const assetRtpCodepage: Rule = {
  id: 'assets/rtp-codepage',
  defaultSeverity: 'warning',
  check(project) {
    const usage = assetUsage(project)
    if (usage.garbled.length === 0) return []
    const [first] = usage.garbled
    const example =
      first === undefined
        ? ''
        : `, for example the ${first.reference.kind} "${first.reference.name}" is "${first.garbled.canonical}" read as ${first.garbled.codePage} instead of ${project.encoding}`
    return [
      {
        message: `${usage.garbled.length} asset references name RTP files whose bytes belong to another code page${example}; the runtime asks for the garbled name and does not find the file, so those files fail to open`,
      },
    ]
  },
}
