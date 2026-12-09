import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'

/**
 * Text that must never reach a report: it would send the reader to a source
 * file, a manual page or one of our own notes instead of describing the game's
 * problem. The check covers every string in `src`, not only message literals,
 * because table values end up in messages too (a field's "section" was once
 * concatenated into a finding). `scripts/check-dist.mjs` repeats the same
 * patterns on the built JavaScript, so a leak cannot pass a release either.
 */
const FORBIDDEN: readonly [RegExp, string][] = [
  [/\.(?:cpp|hpp|h)\b/, 'source file name'],
  [/\.scm\b/, 'R48 schema file name'],
  [/testbed\//, 'testbed path'],
  [/manual2003|manual\/utf8/, 'manual path'],
  [/references\//, 'reference document path'],
  [/未实测/, 'measurement note'],
  [/not RPG_RT/, 'measurement note'],
  [/unverified/i, 'measurement note'],
  [/EasyRPG/, 'interpreter source detail'],
  [/\bR48\b/, 'interpreter schema detail'],
]

function sourceFiles(): string[] {
  const files: string[] = []
  const walk = (directory: string): void => {
    for (const name of readdirSync(directory)) {
      const path = join(directory, name)
      if (statSync(path).isDirectory()) walk(path)
      else if (path.endsWith('.ts')) files.push(path)
    }
  }
  walk('src')
  return files
}

/** Drops a trailing comment so that only the code and its string literals are checked. */
function withoutComment(line: string): string {
  let quote: string | undefined
  for (let index = 0; index < line.length - 1; index++) {
    const char = line[index]
    if (quote !== undefined) {
      if (char === '\\') index++
      else if (char === quote) quote = undefined
      continue
    }
    if (char === "'" || char === '"' || char === '`') {
      quote = char
      continue
    }
    if (char === '/' && line[index + 1] === '/') return line.slice(0, index)
  }
  return line
}

function codeLines(source: string): { line: string; number: number }[] {
  const result: { line: string; number: number }[] = []
  let inBlockComment = false
  source.split(/\r?\n/).forEach((line, index) => {
    const trimmed = line.trim()
    if (inBlockComment) {
      if (trimmed.includes('*/')) inBlockComment = false
      return
    }
    if (trimmed.startsWith('/*')) {
      if (!trimmed.includes('*/')) inBlockComment = true
      return
    }
    if (trimmed.startsWith('//') || trimmed.startsWith('*')) return
    result.push({ line: withoutComment(line), number: index + 1 })
  })
  return result
}

describe('shipped strings', () => {
  it('detects a reference that is spliced into a message', () => {
    const sample = `message: \`command 10440 references \${'src/game_interpreter.cpp:1844'} \`,`
    const matches = FORBIDDEN.some(([pattern]) => pattern.test(withoutComment(sample)))
    assert.equal(matches, true)
    assert.equal(withoutComment("const note = 'src/a.cpp' // see testbed/x"), "const note = 'src/a.cpp' ")
  })

  it('carry no source, manual or measurement references', () => {
    const violations: string[] = []
    for (const file of sourceFiles()) {
      for (const { line, number } of codeLines(readFileSync(file, 'utf8'))) {
        for (const [pattern, label] of FORBIDDEN) {
          if (pattern.test(line)) violations.push(`${file}:${number} has a ${label}: ${line.trim()}`)
        }
      }
    }
    assert.deepEqual(violations, [])
  })
})
