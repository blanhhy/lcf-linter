Generated from the registry by:

```sh
npm run docs:rules-table
```

# Rule table

| Rule | RPG_RT | Other RT | Runs under |
|---|---|---|---|
| `structure/load-failure` | error | — | all |
| `structure/engine-mismatch` | error | — | all |
| `assets/asset-missing` | error | easyrpg: warning | all |
| `assets/rtp-dependency` | info | — | all |
| `assets/rtp-codepage` | warning | — | all |
| `assets/full-package-flag` | hint | — | all |
| `database/id-out-of-range` | info | — | all |
| `database/ref-target-missing` | warning | — | all |
| `database/hp-zero-monster` | warning | — | all |
| `database/negative-element-value` | hint | — | rpg_rt_2k |
| `database/terrain-damage-out-of-range` | hint | — | all |
| `database/editor-range` | hint | — | all |
| `database/enemy-revive-hidden` | hint | — | all |
| `database/field-out-of-range` | hint | — | all |
| `database/unnamed-target` | hint | — | all |
| `database/common-event-trigger` | hint | — | all |
| `map/size-out-of-range` | hint | — | all |
| `map/layer-length-mismatch` | error | — | all |
| `map/event-page-limit` | warning | — | all |
| `map/event-page-trigger` | hint | — | all |
| `map/tree-self-parent` | warning | — | all |
| `map/start-location-unset` | warning | — | all |
| `interpreter/unknown-code` | warning | — | all |
| `interpreter/this-event-in-common-event` | warning | — | all |
| `interpreter/erase-event-in-parallel-page` | hint | easyrpg: warning | all |
| `interpreter/call-recursion` | warning | easyrpg: error | all |
| `commands/param-count-below-min` | warning | — | all |
| `commands/param-int-range` | warning | — | all |
| `commands/param-editor-range` | hint | — | all |
| `commands/param-enum-range` | warning | — | all |
| `commands/db-id-missing` | hint | — | all |
| `commands/move-route-invalid` | warning | — | all |
| `commands/conditional-branch-invalid` | hint | — | all |
| `commands/event-target-missing` | warning | — | all |
| `commands/common-event-target-missing` | warning | — | all |
| `commands/message-too-many-lines` | warning | — | all |
| `commands/message-line-too-long` | warning | — | all |
| `commands/message-line-over-editor-limit` | hint | — | all |
| `commands/battle-slot-out-of-range` | warning | — | all |
| `commands/battle-command-in-map-event` | hint | — | all |
| `commands/controlvars-enemy-outside-battle` | warning | — | all |
| `commands/enemy-encounter-target-missing` | warning | — | all |
| `commands/enemy-encounter-target-not-hidden` | hint | — | all |
| `commands/teleport-target-missing` | warning | — | all |
| `commands/showchoice-limits` | hint | — | all |
| `commands/showchoice-structure` | warning | — | all |
| `commands/conditional-branch-structure` | warning | — | all |
| `commands/branch-duplicate` | warning | — | all |
| `blocks/unpaired-closer` | error | easyrpg: warning | all |
| `blocks/mismatched-closer` | hint | — | all |
| `blocks/indent-mismatch` | hint | — | all |
| `blocks/orphan-continuation` | hint | — | all |
| `blocks/end-placement` | warning | — | all |
| `reachability/dead-map` | info | — | all |
| `reachability/dead-page` | info | — | all |
| `reachability/dead-common-event` | info | — | all |

Total: 56 rules.
