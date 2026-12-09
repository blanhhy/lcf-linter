#!/usr/bin/env node
// Runs lcflint over a tree of real RPG Maker 2000/2003 projects and prints a
// noise report. Used to calibrate rule severity: a rule that fires on shipped
// games without a matching engine failure is a false positive.
//
//   node scripts/validate-games.mjs <project-root> [more roots] [--top N]
//   node scripts/validate-games.mjs D:\Games --top 20
//
// Hidden folders and node_modules are skipped.
import { readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { lintProject } from '../dist/src/index.js'

const args = process.argv.slice(2)

function optionValue(name, fallback) {
  const index = args.indexOf(name)
  return index === -1 ? fallback : args[index + 1] ?? fallback
}

const VALUE_OPTIONS = new Set(['--top', '--encoding', '--runtime'])
const encoding = optionValue('--encoding', 'cp932')
const runtime = optionValue('--runtime', undefined)
const top = Number(optionValue('--top', '10'))
const roots = args.filter((arg, index) => !arg.startsWith('--') && !VALUE_OPTIONS.has(args[index - 1] ?? ''))
if (roots.length === 0) {
  console.error('usage: node scripts/validate-games.mjs <project-root> [more roots] [--top N] [--encoding NAME] [--runtime ID]')
  process.exit(1)
}

const SKIP = new Set(['node_modules'])

function findProjects(root) {
  const found = []
  const stack = [root]
  while (stack.length > 0) {
    const directory = stack.pop()
    if (directory === undefined) continue
    let entries
    try {
      entries = readdirSync(directory, { withFileTypes: true })
    } catch {
      continue
    }
    if (entries.some((entry) => entry.isFile() && entry.name.toLowerCase() === 'rpg_rt.ldb')) found.push(directory)
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith('.') || SKIP.has(entry.name)) continue
      stack.push(join(directory, entry.name))
    }
  }
  return found.sort()
}

const projects = roots.flatMap(findProjects)
const byRule = new Map()
const bySeverity = new Map()
const byProject = new Map()

for (const directory of projects) {
  let result
  try {
    result = lintProject(directory, {
      encoding,
      ...(runtime === undefined ? {} : { runtime }),
    })
  } catch (error) {
    console.log(`skip ${directory}: ${String(error)}`)
    continue
  }
  if (result.diagnostics.length > 0) byProject.set(directory, result.diagnostics.length)
  for (const diagnostic of result.diagnostics) {
    byRule.set(diagnostic.ruleId, (byRule.get(diagnostic.ruleId) ?? 0) + 1)
    bySeverity.set(diagnostic.severity, (bySeverity.get(diagnostic.severity) ?? 0) + 1)
  }
}

function print(title, entries) {
  console.log(`\n${title}`)
  for (const [key, count] of entries) console.log(String(count).padStart(6), key)
}

const sorted = (map) => [...map.entries()].sort((left, right) => right[1] - left[1])
console.log(`roots: ${roots.join(', ')}`)
console.log(`projects: ${String(projects.length)}`)
print('by severity', sorted(bySeverity))
print('by rule', sorted(byRule))
print(`projects with findings (top ${String(top)})`, sorted(byProject).slice(0, top).map(([key, count]) => [count, relative(roots[0] ?? '.', key)]))

