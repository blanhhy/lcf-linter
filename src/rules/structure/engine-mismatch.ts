import type { Rule } from '../types.js'

// The loader records when system.ldbId disagrees with the records the file
// carries; this rule only phrases that fact.
export const engineMismatch: Rule = {
  id: 'structure/engine-mismatch',
  defaultSeverity: 'error',
  check: (project) => {
    const mismatch = project.layoutMismatch
    if (mismatch === undefined) return []
    const message =
      mismatch.declared === 2003
        ? 'system.ldbId is 2003 (2k3) but classes and battleranimations are empty (2k layout)'
        : `system.ldbId is ${String(mismatch.declared)} (2k) but classes or battleranimations are non-empty (2k3 layout)`
    return [{ message, location: { file: 'RPG_RT.ldb' } }]
  },
}
