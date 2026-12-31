import type { RuntimeId } from '../../runtimes/index.js'

export interface NumericRange {
  readonly min: number
  readonly max: number
}

/**
 * One parameter of an event command, as the editor presents it and the interpreter
 * reads it. `active` marks slots that only carry a value in some variants: the
 * editor leaves them uninitialized otherwise and the stored number is whatever
 * was on its stack.
 */
export interface ParamSignature {
  readonly name: string
  readonly type: 'int' | 'bool' | 'enum' | 'ref' | 'string' | 'bitfield' | 'range'
  /** Values the editor offers, per runtime. Absent means no closed set. */
  readonly domains?: Partial<Record<RuntimeId, readonly number[]>>
  /** Editor bounds for a numeric field: the editor cannot produce a value outside. */
  readonly ranges?: Partial<Record<RuntimeId, NumericRange>>
  readonly active?: (parameters: readonly number[]) => boolean
}

export interface CommandSignature {
  readonly code: number
  readonly name: string
  /**
   * Minimum parameter count the interpreter reads (EasyRPG pads short arrays
   * with zeros). Absent when not established for this command.
   */
  readonly minParams?: number
  readonly params: readonly ParamSignature[]
}

export const ALL_RUNTIMES: readonly RuntimeId[] = ['rpg_rt_2k', 'rpg_rt_2k3', 'easyrpg', 'maniacs']

export function everywhere(values: readonly number[]): Partial<Record<RuntimeId, readonly number[]>> {
  return Object.fromEntries(ALL_RUNTIMES.map((runtime) => [runtime, values]))
}

export function everywhereRange(min: number, max: number): Partial<Record<RuntimeId, NumericRange>> {
  return Object.fromEntries(ALL_RUNTIMES.map((runtime) => [runtime, { min, max }]))
}
