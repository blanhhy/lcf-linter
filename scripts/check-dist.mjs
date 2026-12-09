#!/usr/bin/env node
// Guards the published artifact: nothing a user can reach may send them to a
// source file or a manual page. Development material lives in research/ and is
// never compiled; this checks that no string slipped back into src/.
//
//   node scripts/check-dist.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const DIST = 'dist'
const REFERENCE = /testbed\/|manual2003|manual\/utf8|references\/|\.cpp\b|\.hpp\b|\.scm\b|未实测|not RPG_RT|unverified|EasyRPG|R48|§/

function files(directory) {
  const found = []
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) found.push(...files(path))
    else if (entry.name.endsWith('.js')) found.push(path)
  }
  return found
}

if (!statSync(DIST, { throwIfNoEntry: false })?.isDirectory()) {
  console.error(`${DIST}/ is missing; run npm run build first`)
  process.exit(1)
}

const leaks = []
for (const directory of ['tests', 'research']) {
  try {
    statSync(join(DIST, directory))
    leaks.push(`${directory}/ is compiled into ${DIST}/`)
  } catch {
    // Absent is the expected state.
  }
}

for (const file of files(DIST)) {
  const lines = readFileSync(file, 'utf8').split('\n')
  lines.forEach((line, index) => {
    if (REFERENCE.test(line)) leaks.push(`${relative('.', file)}:${index + 1}: ${line.trim().slice(0, 120)}`)
  })
}

if (leaks.length > 0) {
  console.error('the package would expose development references:')
  for (const leak of leaks.slice(0, 25)) console.error(`  ${leak}`)
  process.exit(1)
}

console.log(`package is clean: ${files(DIST).length} modules, no source or manual references`)
