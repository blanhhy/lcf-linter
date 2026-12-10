import { BASE_COMMANDS } from '../../data/commands.js'
import { EASYRPG_CODES } from '../../data/extension-commands.js'
import { MANIACS_COMMANDS } from '../../data/maniacs-commands.js'
import type { RuntimeId } from '../../runtimes/index.js'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommand } from '../commands/walk.js'

const EXTENSIONS: ReadonlySet<number> = new Set(EASYRPG_CODES)

// The vanilla interpreters dispatch the base codes plus the 2k3 battle-event band.
const VANILLA: ReadonlySet<number> = new Set([...BASE_COMMANDS.keys(), ...EASYRPG_CODES])

// command_list.txt is the editor's full menu, so it also lists the base codes;
// the codes it adds are the ones only the patch implements.
export const isManiacsOnly = (code: number): boolean => MANIACS_COMMANDS.has(code) && !VANILLA.has(code)

// What a command does is the interpreter's business, so only the runtime decides
// whether a code has an arm. The engine (2k/2k3) decides which file layout the
// project uses and never enters a check.
function knownAt(code: number, runtime: RuntimeId): boolean {
  if (VANILLA.has(code) || EXTENSIONS.has(code)) return true
  return runtime === 'maniacs' && isManiacsOnly(code)
}

function describeCode(code: number): string {
  const name = MANIACS_COMMANDS.get(code)?.name ?? BASE_COMMANDS.get(code)?.name
  return name === undefined || name === '' ? `${code}` : `${code} ${name}`
}

export const unknownCode: Rule = {
  id: 'interpreter/unknown-code',
  defaultSeverity: 'warning',
  check: (project, context) => {
    const runtime = context.runtime
    const findings: Finding[] = []
    forEachCommand(project, ({ command, location }) => {
      if (knownAt(command.code, runtime)) return
      const reason = isManiacsOnly(command.code)
        ? 'is a Maniacs command, which this runtime does not implement, so it is skipped'
        : 'is not in the command set of this runtime, so it is skipped'
      findings.push({
        message: `${describeLocation(location)}: command ${describeCode(command.code)} ${reason}`,
        location,
      })
    })
    return findings
  },
}

