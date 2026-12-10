import { callRecursion } from '../interpreter/call-recursion.js'
import { eraseEventInParallelPage } from '../interpreter/erase-event-in-parallel-page.js'
import { thisEventInCommonEvent } from '../interpreter/this-event-in-common-event.js'
import { unknownCode } from '../interpreter/unknown-code.js'
import type { Rule } from '../types.js'

/**
 * Rules about what the interpreter does with a command, independent of whether
 * its parameters make sense: an unimplemented code is skipped, ThisEvent has no
 * map parent in a common event, EraseEvent ends a parallel page, and nested
 * calls stop at 1000.
 */
export const INTERPRETER_RULES: readonly Rule[] = [
  unknownCode,
  thisEventInCommonEvent,
  eraseEventInParallelPage,
  callRecursion,
]
