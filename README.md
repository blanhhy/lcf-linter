🌐 English | [简体中文](README_zh.md)

# lcflint

A static analysis tool for RPG Maker 2000 / 2003 projects. Runs on Node.js without a browser and provides both a library and a CLI.

## Usage

```sh
npm install
npm run build

# Text report (encoding must be specified)
node dist/src/cli.js "D:\Games\SomeGame" --encoding 932

# JSON (for consumption by other tools)
node dist/src/cli.js "D:\Games\SomeGame" --encoding 932 --format json

# Specify the runtime and engine
node dist/src/cli.js "D:\Games\SomeGame" --encoding 932 --runtime easyrpg
node dist/src/cli.js "D:\Games\SomeGame" --encoding 932 --engine 2k --runtime rpg_rt_2k
```

`--encoding` is required. It accepts code page numbers (`932`, `936`, `65001`) or `iconv-lite` names (`shift_jis`, `gbk`, `utf8`).

Exit codes: `0` no errors, `1` invalid arguments or configuration, `2` one or more errors found.

## Configuration

lcflint automatically reads `.lcflint.json` from the project directory. Use it to disable rules or override their severity:

```json
{
  "disable": ["reachability/dead-page"],
  "severity": { "commands/message-line-too-long": "hint" }
}
```

- `disable`: rule IDs to skip completely.
- `severity`: severity overrides (`error`, `warning`, `hint`, or `info`).
- Unknown keys, rule IDs, and severity values produce errors rather than being ignored, so typos cannot silently disable a rule.
- `--disable a,b` adds `a` and `b` to `disable`; `--no-config` ignores the file and uses only command-line configuration.

## Severity levels

| Level | Meaning |
|---|---|
| error | The selected runtime throws an error, hangs, or aborts event processing |
| warning | Likely to cause a bug or a significant gameplay issue (for example, clipped text, a missing target, or inconsistent encoding) |
| hint | A minor editor-convention violation (such as indentation or internal-only commands), unreachable code, or an issue that lint cannot yet determine conclusively |
| info | No issue; supplementary information that may be easy to overlook |

Two principles guide severity:

1. **Engine and runtime are separate.** The engine (2k / 2k3) determines the LCF layout. Command sets, parameter signatures, and severity depend on the runtime. Supported runtimes are `rpg_rt_2k`, `rpg_rt_2k3`, `easyrpg`, and `maniacs`.
2. **Judge behavior by the interpreter.** A rule's `defaultSeverity` is its RPG_RT severity; `severityByRuntime` captures differences in other runtimes. For example, EasyRPG treats unmatched block openers/closers as no-ops, so `blocks/unpaired-closer` is downgraded from error to warning under `easyrpg`. Errors in code the interpreter cannot reach (dead maps, pages, or common events) are downgraded to warnings: unreachable code cannot cause a runtime error.

## Rules

| Rule | Default severity | Other runtimes |
|---|---|---|
| `structure/load-failure` | error | — |
| `structure/engine-mismatch` | error | — |
| `assets/asset-missing` | error | easyrpg: warning |
| `assets/rtp-dependency` | info | — |
| `assets/rtp-codepage` | warning | — |
| `assets/full-package-flag` | hint | — |
| `database/id-out-of-range` | hint | — |
| `database/ref-target-missing` | warning | — |
| `database/hp-zero-monster` | warning | — |
| `database/negative-element-value` | hint | — |
| `database/terrain-damage-out-of-range` | hint | — |
| `database/editor-range` | hint | — |
| `database/enemy-revive-hidden` | hint | — |
| `database/field-out-of-range` | hint | — |
| `map/size-out-of-range` | hint | — |
| `map/layer-length-mismatch` | error | — |
| `map/event-page-limit` | warning | — |
| `map/tree-self-parent` | warning | — |
| `map/start-location-unset` | warning | — |
| `commands/unknown-code` | warning | — |
| `commands/param-count-below-min` | warning | — |
| `commands/param-int-range` | warning | — |
| `commands/param-editor-range` | hint | — |
| `commands/param-enum-range` | warning | — |
| `commands/db-id-missing` | hint | — |
| `commands/move-route-invalid` | warning | — |
| `commands/conditional-branch-invalid` | hint | — |
| `commands/this-event-in-common-event` | warning | — |
| `commands/event-target-missing` | warning | — |
| `commands/common-event-target-missing` | warning | — |
| `commands/message-too-many-lines` | warning | — |
| `commands/message-line-too-long` | warning | — |
| `commands/message-line-over-editor-limit` | hint | — |
| `commands/battle-slot-out-of-range` | warning | — |
| `commands/battle-command-in-map-event` | hint | — |
| `commands/controlvars-enemy-outside-battle` | warning | — |
| `commands/enemy-encounter-target-missing` | warning | — |
| `commands/enemy-encounter-target-not-hidden` | hint | — |
| `commands/teleport-target-missing` | warning | — |
| `commands/showchoice-limits` | hint | — |
| `commands/showchoice-structure` | warning | — |
| `commands/conditional-branch-structure` | warning | — |
| `commands/branch-duplicate` | warning | — |
| `blocks/unpaired-closer` | error | easyrpg: warning |
| `blocks/mismatched-closer` | hint | — |
| `blocks/indent-mismatch` | hint | — |
| `blocks/orphan-continuation` | hint | — |
| `blocks/end-placement` | warning | — |
| `reachability/dead-map` | hint | — |
| `reachability/dead-page` | hint | — |
| `reachability/dead-common-event` | hint | — |
| `reachability/call-recursion` | warning | easyrpg: error |

## Library

```ts
import { lintProject, loadProject, RULES, runRules } from 'lcflint'

// Encoding is required; the library does not detect it. The caller chooses
// the appropriate code page.
const result = lintProject('D:/Games/SomeGame', { encoding: '932', runtime: 'easyrpg' })
for (const diagnostic of result.diagnostics) {
  console.log(diagnostic.severity, diagnostic.ruleId, diagnostic.message)
}

// Run only a subset of rules
const project = loadProject('D:/Games/SomeGame', { encoding: '932' })
const mine = RULES.filter((rule) => rule.id.startsWith('commands/'))
```

`lintProject` returns `{ engine, runtime, encoding, diagnostics }`. Each diagnostic's `location` includes the file name, map ID, event ID, page number, and command index to support editor navigation.

`encoding` accepts code page numbers (such as `"932"`), `iconv-lite` names (such as `"shift_jis"`), and values used by EasyRPG in `RPG_RT.ini` (such as `"65001"`, equivalent to `utf8`). Both `loadProject` and `lintProject` require an explicit encoding; they do not read it from the ini file or detect it automatically.

## Build and development

```sh
npm run typecheck
npm run build      # Compile the library and CLI
npm test           # Unit tests on dist
npm run matrix     # Randomized parameter tests
npm run pack       # Build an installable npm tarball
```
