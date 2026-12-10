import { commonEventTrigger } from '../database/common-event-trigger.js'
import { databaseEditorRange } from '../database/editor-range.js'
import { enemyReviveHidden } from '../database/enemy-revive-hidden.js'
import { fieldOutOfRange } from '../database/field-out-of-range.js'
import { hpZeroMonster } from '../database/hp-zero-monster.js'
import { idOutOfRange } from '../database/id-out-of-range.js'
import { negativeElementValue } from '../database/negative-element-value.js'
import { refTargetMissing } from '../database/ref-target-missing.js'
import { terrainDamageOutOfRange } from '../database/terrain-damage-out-of-range.js'
import { unnamedTarget } from '../database/unnamed-target.js'
import type { Rule } from '../types.js'

export const DATABASE_RULES: readonly Rule[] = [
  idOutOfRange,
  refTargetMissing,
  hpZeroMonster,
  negativeElementValue,
  terrainDamageOutOfRange,
  databaseEditorRange,
  enemyReviveHidden,
  fieldOutOfRange,
  unnamedTarget,
  commonEventTrigger,
]
