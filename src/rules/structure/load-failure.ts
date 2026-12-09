import type { Finding, Rule } from '../types.js'

const MAP_FILE = /^Map\d+\.lmu$/i
const SAVE_FILE = /^Save\d+\.lsd$/i

function severityOf(fileName: string, message: string): Finding['severity'] {
  if (/\.ini$/i.test(fileName)) return 'info'
  if (message !== 'file not found') return 'error'
  if (MAP_FILE.test(fileName)) return 'warning'
  if (SAVE_FILE.test(fileName)) return 'warning'
  return 'error'
}

function describe(fileName: string, message: string): string {
  if (!MAP_FILE.test(fileName)) return `${fileName}: ${message}`
  return `${fileName}: ${message}; the map tree lists this map, so entering it fails`
}

export const loadFailure: Rule = {
  id: 'structure/load-failure',
  defaultSeverity: 'error',
  check: (project) =>
    project.loadFailures.map((failure) => ({
      severity: severityOf(failure.fileName, failure.message),
      message: describe(failure.fileName, failure.message),
      location: { file: failure.fileName },
    })),
}
