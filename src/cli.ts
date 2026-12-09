#!/usr/bin/env node
import { statSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { formatReport } from './diagnostics/format.js'
import type { Engine } from './model/project.js'
import { isRuntimeId, RUNTIME_IDS } from './runtimes/index.js'
import { lintProject } from './lint.js'

const USAGE = `usage: lcflint <projectDir> --encoding <name> [--format text|json] [--runtime ${RUNTIME_IDS.join('|')}] [--engine 2k|2k3] [--disable ruleId,ruleId...] [--no-config]

  --encoding  code page or encoding name used to decode the game text ("932", "shift_jis", "65001").
              Required: lcflint does not detect encodings.`

const EXIT_OK = 0
const EXIT_USAGE = 1
const EXIT_ERRORS = 2

const OPTIONS = {
  encoding: { type: 'string' },
  format: { type: 'string', default: 'text' },
  runtime: { type: 'string' },
  engine: { type: 'string' },
  disable: { type: 'string' },
  'no-config': { type: 'boolean' },
  help: { type: 'boolean', short: 'h' },
} as const

function usageError(message: string): number {
  process.stderr.write(`${message}\n${USAGE}\n`)
  return EXIT_USAGE
}

function main(argv: string[]): number {
  let parsed
  try {
    parsed = parseArgs({ args: argv, allowPositionals: true, strict: true, options: OPTIONS })
  } catch (error) {
    return usageError(error instanceof Error ? error.message : String(error))
  }
  const { values, positionals } = parsed
  if (values.help === true) {
    process.stdout.write(`${USAGE}\n`)
    return EXIT_OK
  }
  if (positionals.length !== 1) return usageError('expected exactly one project directory')
  const directory = positionals[0]
  if (directory === undefined) return usageError('expected exactly one project directory')
  if (values.encoding === undefined) return usageError('missing --encoding')
  if (values.format !== 'text' && values.format !== 'json') {
    return usageError(`unknown format: ${values.format}`)
  }
  if (values.runtime !== undefined && !isRuntimeId(values.runtime)) {
    return usageError(`unknown runtime: ${values.runtime}`)
  }
  if (values.engine !== undefined && values.engine !== '2k' && values.engine !== '2k3') {
    return usageError(`unknown engine: ${values.engine}`)
  }
  if (!statSync(directory, { throwIfNoEntry: false })?.isDirectory()) {
    return usageError(`not a project directory: ${directory}`)
  }

  const disable = (values.disable ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => id.length > 0)

  let result
  try {
    result = lintProject(directory, {
      encoding: values.encoding,
      ...(values.runtime === undefined ? {} : { runtime: values.runtime }),
      ...(values.engine === undefined ? {} : { engine: values.engine as Engine }),
      ...(disable.length === 0 ? {} : { config: { disable } }),
      ...(values['no-config'] === true ? { ignoreConfigFile: true } : {}),
    })
  } catch (error) {
    return usageError(error instanceof Error ? error.message : String(error))
  }
  process.stdout.write(
    formatReport(
      {
        directory,
        engine: result.engine,
        runtime: result.runtime,
        encoding: result.encoding,
        diagnostics: result.diagnostics,
      },
      values.format,
    ),
  )
  return result.diagnostics.some((diagnostic) => diagnostic.severity === 'error')
    ? EXIT_ERRORS
    : EXIT_OK
}

process.exitCode = main(process.argv.slice(2))
