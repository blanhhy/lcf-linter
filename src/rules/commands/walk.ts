import type { EventCommand } from 'rpgrt'
import type { Location } from '../../diagnostics/diagnostic.js'
import type { Project } from '../../model/project.js'

export interface CommandSite {
  command: EventCommand
  location: Location
}

export function describeLocation(location: Location): string {
  if (location.commonEventId !== undefined) {
    return `common event #${location.commonEventId} command #${location.commandIndex ?? 0}`
  }
  if (location.troopId !== undefined) {
    return `troop #${location.troopId} page #${location.troopPageId ?? 0} command #${location.commandIndex ?? 0}`
  }
  return `map #${location.mapId ?? 0} event #${location.eventId ?? 0} page #${location.pageId ?? 0} command #${location.commandIndex ?? 0}`
}

export interface CommandList {
  commands: readonly EventCommand[]
  locate: (commandIndex: number) => Location
}

export function forEachCommandList(project: Project, visit: (list: CommandList) => void): void {
  for (const map of project.maps) {
    for (const event of map.unit.events) {
      for (const page of event.pages) {
        visit({
          commands: page.eventCommands,
          locate: (commandIndex) => ({
            file: map.fileName,
            mapId: map.mapId,
            eventId: event.id,
            pageId: page.id,
            commandIndex,
          }),
        })
      }
    }
  }
  for (const commonEvent of project.database?.commonevents ?? []) {
    visit({
      commands: commonEvent.eventCommands,
      locate: (commandIndex) => ({ file: 'RPG_RT.ldb', commonEventId: commonEvent.id, commandIndex }),
    })
  }
}

/**
 * Battle event command lists. Troop pages reuse the same code space for the
 * battle-only commands, so general rules must not read them: 10710 is Enemy
 * Encounter on the map, but a troop page's enemy-encounter switch is 13150.
 */
export function forEachBattleCommandList(project: Project, visit: (list: CommandList) => void): void {
  for (const troop of project.database?.troops ?? []) {
    troop.pages.forEach((page, index) => {
      visit({
        commands: page.eventCommands,
        locate: (commandIndex) => ({
          file: 'RPG_RT.ldb',
          troopId: troop.id,
          troopPageId: index + 1,
          commandIndex,
        }),
      })
    })
  }
}

export function forEachBattleCommand(project: Project, visit: (site: CommandSite) => void): void {
  forEachBattleCommandList(project, (list) => {
    list.commands.forEach((command, commandIndex) => {
      visit({ command, location: list.locate(commandIndex) })
    })
  })
}

export function forEachCommand(project: Project, visit: (site: CommandSite) => void): void {
  forEachCommandList(project, (list) => {
    list.commands.forEach((command, commandIndex) => {
      visit({ command, location: list.locate(commandIndex) })
    })
  })
}
