import { engineMismatch } from '../structure/engine-mismatch.js'
import { loadFailure } from '../structure/load-failure.js'
import type { Rule } from '../types.js'

export const STRUCTURE_RULES: readonly Rule[] = [loadFailure, engineMismatch]
