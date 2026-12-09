export type Severity = 'error' | 'warning' | 'hint' | 'info'

export interface Location {
  file: string
  mapId?: number
  eventId?: number
  pageId?: number
  commandIndex?: number
  commonEventId?: number
  troopId?: number
  troopPageId?: number
}

export interface Diagnostic {
  ruleId: string
  severity: Severity
  message: string
  location?: Location
}
