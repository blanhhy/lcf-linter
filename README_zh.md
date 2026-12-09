🌐 [English](README.md) | 简体中文

# lcflint

RPG Maker 2000 / 2003 工程的静态分析工具。纯 Node 运行无需浏览器，同时提供库与 CLI。

## 用法

```sh
npm install
npm run build

# 文本报告（编码必须显式指定）
node dist/src/cli.js "D:\Games\SomeGame" --encoding 932

# JSON（便于其他工具消费）
node dist/src/cli.js "D:\Games\SomeGame" --encoding 932 --format json

# 指定运行时与引擎
node dist/src/cli.js "D:\Games\SomeGame" --encoding 932 --runtime easyrpg
node dist/src/cli.js "D:\Games\SomeGame" --encoding 932 --engine 2k --runtime rpg_rt_2k
```

`--encoding` 是必填项：接受代码页数字（`932`、`936`、`65001`）或 iconv-lite 名称（`shift_jis`、`gbk`、`utf8`）。

退出码：`0` 无 error，`1` 参数或配置错误，`2` 存在 error。

## 配置

工程目录下的 `.lcflint.json` 会自动读取，用来关掉不需要的规则或调整级别：

```json
{
  "disable": ["reachability/dead-page"],
  "severity": { "commands/message-line-too-long": "hint" }
}
```

- `disable`：完全不运行的规则 id。
- `severity`：覆盖规则的级别（`error` / `warning` / `hint` / `info`）。
- 未知的键、未知的规则 id、未知的级别都会报错而不是被忽略，避免拼写错误让规则静默失效。
- `--disable a,b` 等价于把 `a`、`b` 追加进 `disable`；`--no-config` 忽略文件，只保留命令行传入的配置。

## 严重度

| 级别 | 含义 |
|---|---|
| error | 当前运行时下会抛错、卡死或中止事件 |
| warning | 可能造成 bug，或明显的体验问题（文本超宽被截断、目标缺失、编码不一致等） |
| hint | 轻度违反编辑器约定（缩进、纯内部指令），不可达代码等；或 lint 目前无法定论 |
| info | 没有问题，只是补充容易忽略的信息 |

两条基准：

1. **引擎与运行时分离。** 引擎（2k / 2k3）只决定 LCF 布局；指令集、参数签名与严重度按运行时区分。运行时是 `rpg_rt_2k`、`rpg_rt_2k3`、`easyrpg`、`maniacs`。
2. **按解释器定位。** 规则的 `defaultSeverity` 是 RPG_RT 下的级别，`severityByRuntime` 表达其它运行时的宽容度（例如 EasyRPG 把游离的开启/结束指令当空操作，`blocks/unpaired-closer` 在 `easyrpg` 下由 error 降为 warning）。解释器到不了的代码（死地图/死页面/死公共事件）里的 error 一律降为 warning：不会执行的代码不可能抛错。

## 规则

| 规则 | 默认级别 | 其它运行时 |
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

## 库

```ts
import { lintProject, loadProject, RULES, runRules } from 'lcflint'

// 编码必须指定，库不做编码探测：调用方自己决定用哪个代码页。
const result = lintProject('D:/Games/SomeGame', { encoding: '932', runtime: 'easyrpg' })
for (const diagnostic of result.diagnostics) {
  console.log(diagnostic.severity, diagnostic.ruleId, diagnostic.message)
}

// 只跑一组规则
const project = loadProject('D:/Games/SomeGame', { encoding: '932' })
const mine = RULES.filter((rule) => rule.id.startsWith('commands/'))
```

`lintProject` 返回 `{ engine, runtime, encoding, diagnostics }`；诊断的 `location` 带文件名、地图 ID、事件 ID、页号和指令索引，便于编辑器跳转。

`encoding` 接受代码页数字（`"932"`）、iconv-lite 名称（`"shift_jis"`）或 EasyRPG 写在 `RPG_RT.ini` 里的值（`"65001"`，等价于 `utf8`）。`loadProject` / `lintProject` 都要求显式传入，不会读取 ini、也不会探测。

## 开发

```sh
npm run typecheck
npm run build      # 编译库与 CLI
npm test           # 产物单元测试
npm run matrix     # 随机数值测试
npm run typecheck  # 构建 npm 包
```
