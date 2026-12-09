import { eventPageLimit } from '../map/event-page-limit.js'
import { layerLengthMismatch } from '../map/layer-length-mismatch.js'
import { sizeOutOfRange } from '../map/size-out-of-range.js'
import { startLocationUnset } from '../map/start-location-unset.js'
import { treeSelfParent } from '../map/tree-self-parent.js'
import type { Rule } from '../types.js'

export const MAP_RULES: readonly Rule[] = [
  sizeOutOfRange,
  layerLengthMismatch,
  eventPageLimit,
  treeSelfParent,
  startLocationUnset,
]
