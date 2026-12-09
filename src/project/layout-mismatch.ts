// RPG_RT picks the engine from system.ldbId (EasyRPG-Player src/player.cpp:838:
// `lcf::Data::system.ldb_id == 2003` selects the 2k3 runtime). A file can say
// 2000 while carrying 2k3 records, or say 2003 with none: the runtime then hides
// data the editor wrote, or runs with an empty class table. That is a property of
// the file, so the loader records it while the 2k3 tables are still intact and
// the layout normalizer has not cleared them yet.
import type { Database } from 'rpgrt'
import type { Engine, LayoutMismatch } from '../model/project.js'

export function findLayoutMismatch(database: Database): LayoutMismatch | undefined {
  const declared = database.system.ldbId
  const carries2k3Tables = database.classes.length > 0 || database.battleranimations.length > 0
  const actual: Engine = carries2k3Tables ? '2k3' : '2k'
  if ((declared === 2003) === (actual === '2k3')) return undefined
  return { declared, actual }
}
