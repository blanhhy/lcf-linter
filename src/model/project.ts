import type { Database, MapUnit, Save, TreeMap } from 'rpgrt'

export type Engine = '2k' | '2k3'

export interface LoadFailure {
  fileName: string
  message: string
}

export interface LoadedMap {
  fileName: string
  mapId: number
  unit: MapUnit
}

export interface LoadedSave {
  fileName: string
  save: Save
}

/**
 * system.ldbId disagrees with the records the file actually carries. The runtime
 * picks its engine from system.ldbId, so a 2000 id hides 2k3 data from 2k and a
 * 2003 id runs with an empty class table.
 */
export interface LayoutMismatch {
  /** system.ldbId as stored in the file. */
  declared: number
  /** Layout implied by the records the file actually carries. */
  actual: Engine
}

export interface Project {
  directory: string
  engine: Engine
  encoding: string
  /**
   * Set by the loader when system.ldbId disagrees with the records the file
   * actually carries. Reported by structure/engine-mismatch; rules never read
   * the engine to decide what to check.
   */
  layoutMismatch?: LayoutMismatch
  /**
   * The raw [RPG_RT] FullPackageFlag value. RPG_RT only tests whether it is non-empty
   * (silences the startup warning about a missing RuntimePackagePath); EasyRPG needs "1".
   */
  fullPackageFlag?: string
  database?: Database
  treeMap?: TreeMap
  maps: LoadedMap[]
  saves: LoadedSave[]
  loadFailures: LoadFailure[]
}
