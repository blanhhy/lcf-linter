import { COMMAND_SIGNATURES } from '../../data/command-signatures/index.js'
import type { Finding, Rule } from '../types.js'
import { describeLocation, forEachCommand } from './walk.js'

const TELEPORT_CODE = 11810
const OPERATION_ADD = 0

function commandLabel(code: number): string {
  const name = COMMAND_SIGNATURES.get(code)?.name
  return name === undefined || name === '' ? `${code}` : `${code} ${name}`
}

// 11810 parameters: [0] operation (0 add, non-zero remove), [1] map id,
// [2] x, [3] y, [4] switch on, [5] switch id (EasyRPG
// src/game_interpreter.cpp:3520-3534). A direct map target may also be an
// area node: areas have no .lmu of their own, but are in the .lmt tree and
// EasyRPG resolves them to their parent map (src/game_player.cpp:88-95), so
// the tree id set, not the loaded-map set, decides existence.
//
// parameters[2]/[3] are not checked: neither the manual nor EasyRPG gives a
// numeric coordinate range (game_player.cpp:110-117 passes them to MoveTo
// unchanged), so there is no documented bound to enforce.
export const teleportTargetMissing: Rule = {
  id: 'commands/teleport-target-missing',
  defaultSeverity: 'warning',
  check: (project) => {
    const knownMapIds = new Set<number>()
    if (project.treeMap !== undefined) {
      for (const mapInfo of project.treeMap.maps) knownMapIds.add(mapInfo.id)
    } else {
      // No readable tree: fall back to the maps that were loaded.
      for (const map of project.maps) knownMapIds.add(map.mapId)
    }

    const findings: Finding[] = []
    forEachCommand(project, ({ command, location }) => {
      if (command.code !== TELEPORT_CODE) return
      // Remove (non-zero operation) for a missing map is a harmless no-op;
      // only Add can leave a target that later fails to teleport.
      if ((command.parameters[0] ?? 0) !== OPERATION_ADD) return
      const mapId = command.parameters[1]
      if (mapId === undefined || knownMapIds.has(mapId)) return
      findings.push({
        message: `${describeLocation(location)}: command ${commandLabel(command.code)} (parameters[1]) adds teleport target map #${mapId}, which does not exist in the project's map tree; using the target stops the game with an error`,
        location,
      })
    })
    return findings
  },
}
