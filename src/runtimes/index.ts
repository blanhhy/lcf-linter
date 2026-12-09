import type { Engine } from '../model/project.js'

/**
 * The interpreter that runs the game. The engine (2k/2k3) only decides how the
 * LCF files are parsed; what a command does — and whether it is tolerated — is a
 * property of the runtime. RPG_RT ships one binary per engine, so those two are
 * distinct runtimes. EasyRPG Player and Maniacs are single runtimes running both
 * games alike.
 */
export const RUNTIME_IDS = ['rpg_rt_2k', 'rpg_rt_2k3', 'easyrpg', 'maniacs'] as const

export type RuntimeId = (typeof RUNTIME_IDS)[number]

const RUNTIME_ENGINES: Partial<Record<RuntimeId, Engine>> = {
  rpg_rt_2k: '2k',
  rpg_rt_2k3: '2k3',
}

export function isRuntimeId(value: string): value is RuntimeId {
  return (RUNTIME_IDS as readonly string[]).includes(value)
}

/** The engine a runtime is tied to, or `undefined` when it runs both. */
export function engineOfRuntime(runtime: RuntimeId): Engine | undefined {
  return RUNTIME_ENGINES[runtime]
}

/** The RPG_RT runtime that matches a project's engine. */
export function runtimeOfEngine(engine: Engine): RuntimeId {
  return engine === '2k' ? 'rpg_rt_2k' : 'rpg_rt_2k3'
}
