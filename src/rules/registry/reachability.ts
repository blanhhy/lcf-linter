import { deadCommonEvent, deadMap, deadPage } from '../reachability/dead-content.js'
import type { Rule } from '../types.js'

export const REACHABILITY_RULES: readonly Rule[] = [deadMap, deadPage, deadCommonEvent]

