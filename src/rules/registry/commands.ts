import { battleCommandInMapEvent } from '../commands/battle-command-in-map-event.js'
import { callRecursion } from '../commands/call-recursion.js'
import { battleSlotOutOfRange } from '../commands/battle-slot-out-of-range.js'
import { commonEventTargetMissing } from '../commands/common-event-target-missing.js'
import { controlVarsEnemyOutsideBattle } from '../commands/controlvars-enemy-outside-battle.js'
import { enemyEncounterTargetMissing } from '../commands/enemy-encounter-target-missing.js'
import { enemyEncounterTargetNotHidden } from '../commands/enemy-encounter-target-not-hidden.js'
import { eventTargetMissing } from '../commands/event-target-missing.js'
import { messageLineOverEditorLimit } from '../commands/message-line-over-editor-limit.js'
import { messageLineTooLong } from '../commands/message-line-too-long.js'
import { messageTooManyLines } from '../commands/message-too-many-lines.js'
import { paramCountBelowMin } from '../commands/param-count-below-min.js'
import { paramEditorRange } from '../commands/param-editor-range.js'
import { paramEnumRange } from '../commands/param-enum-range.js'
import { paramIntRange } from '../commands/param-int-range.js'
import { showChoiceLimits } from '../commands/showchoice-limits.js'
import { showChoiceStructure } from '../commands/showchoice-structure.js'
import { conditionalBranchStructure } from '../commands/conditional-branch-structure.js'
import { branchDuplicate } from '../commands/branch-duplicate.js'
import { teleportTargetMissing } from '../commands/teleport-target-missing.js'
import { thisEventInCommonEvent } from '../commands/this-event-in-common-event.js'
import { unknownCode } from '../commands/unknown-code.js'
import { dbIdMissing } from '../commands/db-id-missing.js'
import { conditionalBranchInvalid } from '../commands/conditional-branch-invalid.js'
import { moveRouteInvalid } from '../commands/move-route-invalid.js'
import type { Rule } from '../types.js'

export const COMMAND_RULES: readonly Rule[] = [
  unknownCode,
  callRecursion,
  paramCountBelowMin,
  paramIntRange,
  paramEditorRange,
  paramEnumRange,
  dbIdMissing,
  moveRouteInvalid,
  conditionalBranchInvalid,
  thisEventInCommonEvent,
  eventTargetMissing,
  commonEventTargetMissing,
  messageTooManyLines,
  messageLineTooLong,
  messageLineOverEditorLimit,
  battleSlotOutOfRange,
  battleCommandInMapEvent,
  controlVarsEnemyOutsideBattle,
  enemyEncounterTargetMissing,
  enemyEncounterTargetNotHidden,
  teleportTargetMissing,
  showChoiceLimits,
  showChoiceStructure,
  conditionalBranchStructure,
  branchDuplicate,
]
