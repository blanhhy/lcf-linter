import { indentMismatch } from '../blocks/indent-mismatch.js'
import { orphanContinuation } from '../blocks/orphan-continuation.js'
import { mismatchedCloser } from '../blocks/mismatched-closer.js'
import { unpairedCloser } from '../blocks/unpaired-closer.js'
import { endPlacement } from '../blocks/end-placement.js'
import type { Rule } from '../types.js'

export const BLOCK_RULES: readonly Rule[] = [
  unpairedCloser,
  mismatchedCloser,
  indentMismatch,
  orphanContinuation,
  endPlacement,
]
