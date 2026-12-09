import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'

// The engine decides how RPG_RT.ldb is laid out, which the loader resolves and
// normalizes (src/project/layout.ts). A check that branches on the engine decides
// what exists instead of reading what the file says, so it is not allowed:
// varying only the engine must never change which rules run or how loud they are.
const CHECK_DIRECTORIES = ['src/rules', 'src/analysis']
const ENGINE_REFERENCE = /\bproject\.engine\b|\b\.engines\b|\bengine\s*===\s*'2k/

function typescriptFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return typescriptFiles(path)
    return entry.name.endsWith('.ts') ? [path] : []
  })
}

describe('checks do not read the engine', () => {
  for (const directory of CHECK_DIRECTORIES) {
    it(directory, () => {
      const offenders = typescriptFiles(directory).filter((path) =>
        ENGINE_REFERENCE.test(readFileSync(path, 'utf8')),
      )
      assert.deepEqual(offenders, [])
    })
  }
})
