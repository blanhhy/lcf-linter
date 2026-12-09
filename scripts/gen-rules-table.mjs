// Regenerate docs/rules_table.md from the rule registry.
// Run after `npm run build`: node scripts/rules-table.mjs
import { writeFileSync } from 'node:fs'
import { RULES } from '../dist/src/index.js'

const header = [
  'Generated from the registry by:',
  '',
  '```sh',
  'npm run docs:rules-table',
  '```',
  ``,
  '# Rule table',
  '',
  '| Rule | RPG_RT | Other RT | Runs under |',
  '|---|---|---|---|',
]

const rows = RULES.map((rule) => {
  const others = Object.entries(rule.severityByRuntime ?? {})
    .map(([runtime, severity]) => `${runtime}: ${String(severity)}`)
    .join(', ')
  const runs = rule.runtimes?.join(', ') ?? ''
  return `| \`${rule.id}\` | ${rule.defaultSeverity} | ${others === '' ? '—' : others} | ${runs === '' ? 'all' : runs} |`
})

const footer = [
  '',
  `Total: ${String(RULES.length)} rules.`,
  '',
]

writeFileSync('docs/rules_table.md', [...header, ...rows, ...footer].join('\n'), 'utf8')
console.log(`Written docs/rules_table.md: ${String(RULES.length)} rules`)
