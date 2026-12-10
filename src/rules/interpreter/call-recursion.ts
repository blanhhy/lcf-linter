import type { EventCommand } from 'rpgrt'
import type { Location } from '../../diagnostics/diagnostic.js'
import type { Project } from '../../model/project.js'
import type { Finding, Rule } from '../types.js'
import { describeLocation } from '../commands/walk.js'

const CALL_EVENT = 12330
const CALL_EVENT_COMMON = 0
const CALL_EVENT_MAP = 1
const NESTING_LIMIT = 1000

// Commands that can make a call conditional: a loop, branch, choice, input,
// label jump, or a command that ends the interpreter. A cycle that contains one
// of them may never recurse; a cycle without one always recurses.
const CONTROL_FLOW = new Set([
  10140, // ShowChoice
  10150, // InputNumber
  12010, // ConditionalBranch
  12011, // Else
  12110, // Label
  12111, // JumpToLabel
  12210, // Loop
  12220, // BreakLoop
  12310, // EndEventProcessing
  13310, // ConditionalBranch_B
])

interface Node {
  key: string
  label: string
  commands: readonly EventCommand[]
  locate: (commandIndex: number) => Location
  /** Set for map event pages so CallEvent type 1 can resolve within the map. */
  mapId?: number
}

interface Edge {
  to: string
  command: EventCommand
  location: Location
}

function buildNodes(project: Project): { nodes: Map<string, Node>; commonEvents: Map<number, string> } {
  const nodes = new Map<string, Node>()
  const commonEvents = new Map<number, string>()

  for (const map of project.maps) {
    for (const event of map.unit.events) {
      event.pages.forEach((page, pageIndex) => {
        const key = `map:${map.mapId}:${event.id}:${pageIndex + 1}`
        nodes.set(key, {
          key,
          label: `map #${map.mapId} event #${event.id} page #${page.id}`,
          commands: page.eventCommands,
          mapId: map.mapId,
          locate: (commandIndex) => ({
            file: map.fileName,
            mapId: map.mapId,
            eventId: event.id,
            pageId: page.id,
            commandIndex,
          }),
        })
      })
    }
  }

  for (const commonEvent of project.database?.commonevents ?? []) {
    const key = `ce:${commonEvent.id}`
    commonEvents.set(commonEvent.id, key)
    nodes.set(key, {
      key,
      label: `common event #${commonEvent.id}`,
      commands: commonEvent.eventCommands,
      locate: (commandIndex) => ({ file: 'RPG_RT.ldb', commonEventId: commonEvent.id, commandIndex }),
    })
  }

  for (const troop of project.database?.troops ?? []) {
    for (const page of troop.pages) {
      const key = `troop:${troop.id}:${page.id}`
      nodes.set(key, {
        key,
        label: `troop #${troop.id} page #${page.id}`,
        commands: page.eventCommands,
        locate: () => ({ file: 'RPG_RT.ldb' }),
      })
    }
  }

  return { nodes, commonEvents }
}

function mapPageKey(project: Project, mapId: number, eventId: number, pageNumber: number): string | undefined {
  const map = project.maps.find((candidate) => candidate.mapId === mapId)
  const event = map?.unit.events.find((candidate) => candidate.id === eventId)
  if (event === undefined) return undefined
  // The editor numbers pages 1..N; CallEvent stores that 1-based number.
  if (pageNumber >= 1 && pageNumber <= event.pages.length) return `map:${mapId}:${eventId}:${pageNumber}`
  const index = event.pages.findIndex((page) => page.id === pageNumber)
  return index < 0 ? undefined : `map:${mapId}:${eventId}:${index + 1}`
}

function edgesOf(project: Project, node: Node, commonEvents: Map<number, string>): Edge[] {
  const edges: Edge[] = []
  node.commands.forEach((command, commandIndex) => {
    if (command.code !== CALL_EVENT) return
    const location = node.locate(commandIndex)
    const mode = command.parameters[0]
    if (mode === CALL_EVENT_COMMON) {
      const to = commonEvents.get(command.parameters[1] ?? 0)
      if (to !== undefined) edges.push({ to, command, location })
      return
    }
    // A common event has no current map, so a type-1 call from one cannot be
    // resolved statically and is left out rather than guessed.
    if (mode !== CALL_EVENT_MAP || node.mapId === undefined) return
    const to = mapPageKey(project, node.mapId, command.parameters[1] ?? 0, command.parameters[2] ?? 0)
    if (to !== undefined) edges.push({ to, command, location })
  })
  return edges
}

export const callRecursion: Rule = {
  id: 'interpreter/call-recursion',
  // RPG_RT documents a limit of 1000 nested event calls (eventssummary.htm: "You
  // can only call 1000 events recursively"), and EasyRPG exits when it is
  // exceeded (game_interpreter.h:144 call_stack_limit = 1000,
  // game_interpreter.cpp:119-120, output.cpp:273-301 "EasyRPG Player will close
  // now"). A cycle without any control flow in it always reaches that limit;
  // one with a branch or loop may never recurse.
  defaultSeverity: 'warning',
  severityByRuntime: { easyrpg: 'error' },
  check: (project) => {
    const { nodes, commonEvents } = buildNodes(project)
    const edges = new Map<string, Edge[]>()
    for (const node of nodes.values()) edges.set(node.key, edgesOf(project, node, commonEvents))

    const findings: Finding[] = []
    const reported = new Set<string>()
    const state = new Map<string, 1 | 2>() // 1 = on the current path, 2 = finished
    const path: string[] = []

    const visit = (key: string): void => {
      state.set(key, 1)
      path.push(key)
      for (const edge of edges.get(key) ?? []) {
        const next = state.get(edge.to)
        if (next === 1) {
          const start = path.indexOf(edge.to)
          const cycle = path.slice(start)
          const signature = [...cycle].sort().join('|')
          if (reported.has(signature)) continue
          reported.add(signature)
          findings.push(cycleFinding(nodes, cycle, edge))
        } else if (next === undefined) {
          visit(edge.to)
        }
      }
      path.pop()
      state.set(key, 2)
    }

    for (const key of nodes.keys()) {
      if (state.get(key) === undefined) visit(key)
    }
    return findings
  },
}

function cycleFinding(nodes: Map<string, Node>, cycle: readonly string[], closing: Edge): Finding {
  const labels = [...cycle.map((key) => nodes.get(key)?.label ?? key), nodes.get(cycle[0] ?? '')?.label ?? '']
  const guarded = cycle.some((key) => (nodes.get(key)?.commands ?? []).some((command) => CONTROL_FLOW.has(command.code)))
  const limit =
    'the runtime allows 1000 nested event calls and stops the game when the limit is exceeded'
  const message = guarded
    ? `${describeLocation(closing.location)}: command ${closing.command.code} CallEvent closes a possible call cycle (${labels.join(' -> ')}); ${limit} (a branch, loop or jump may end the cycle before it repeats)`
    : `${describeLocation(closing.location)}: command ${closing.command.code} CallEvent closes a call cycle with no branch, loop or jump in it (${labels.join(' -> ')}); ${limit}`
  if (guarded) return { message, location: closing.location, severity: 'warning' }
  return { message, location: closing.location }
}


