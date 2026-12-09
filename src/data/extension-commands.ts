// Codes documented in rpgmaker-lcf-skill data/commands.json and references/events.md
// section 7.1 that the 129-entry base table does not list. They sit in the 2k3
// battle-event band and are treated as known for every runtime.
const EASYRPG_CODES: readonly number[] = [2002, 2003, 2050, 2051, 2052, 2053, 2055, 2056, 2057, 2058]

export { EASYRPG_CODES }

// Maniacs-only codes live in maniacs-commands.ts (generated from the 241028 patch's
// command_list.txt), so the two lists do not drift.
