---
title: "Compatibility"
description: "Tested TFS 0.4 revisions, supported databases, inherited fixes, AACs, and current limits."
lang: "en"
sidebar:
  label: "Compatibility"
---

<!-- source: docs/en/COMPATIBILITY.md -->

OTZ implements the 8.60 protocol and TFS 0.4 server behavior using `r3777` as the reference for datapacks, `config.lua`, SQL schemas, and the Lua API. For line-by-line coverage, see the [technical compatibility matrix](https://github.com/bitebait/otz/blob/main/scripts/compat/MATRIX.md).

## TFS 0.4 datapacks

OTZ supports SQLite, MySQL (strict mode), and MariaDB for TFS 0.4 (8.60) servers. The table below lists the exact combinations already validated in automated end-to-end tests (boot, login, movement, combat, NPCs and persistence across restarts):

| Revision | SQLite | MySQL | MariaDB | Notes |
|---|---|---|---|---|
| `r3777` | Tested | - | Tested | API and behavior reference. |
| `r3884` | Tested | Tested | Tested | Supports `r3884` `items.xml` and optional Lua arguments. |
| `r3973` | Tested | - | - | Original 8.60 datapack validated. |
| `r3749` | Tested* | - | - | Remove the trailing comma in `data/lib/000-constant.lua` on a copy. |

Cells marked `-` have no dedicated end-to-end run yet; general database support still applies.

Run `./otz --check` before boot. It reports Lua and datapack issues with file and line. macOS binaries for Apple Silicon and Intel still await broader community end-to-end testing.

### Notes for custom `r3884` Lua scripts

- `getPlayerSkillLevel(cid, skill)` returns base skill by default (pass `false` as third argument for effective skill). For `getCreatureMaxHealth`, `getCreatureMaxMana`, and `getPlayerSoul`, pass `true` as second argument for the base value.
- `getTownTemplePosition` reads town ID from its first argument.
- `dodirectory` loads Lua files from `dataDirectory` (pass `true` as second argument for subdirectories; symlinks inside the datapack are rejected).

## Inherited TFS 0.4 fixes

OTZ keeps 8.60 gameplay faithful while closing classic security, persistence and stability bugs from TFS 0.4.

| Area | What failed in TFS 0.4 | How OTZ handles it |
|---|---|---|
| Lua code injection | Player input in books, reports, opcodes, talkactions, and NPCs could run as Lua. | Treats player input strictly as text, never code. |
| SQL injection and escaping | Concatenated queries, broken SQLite escaping, unescaped `LIKE` wildcards. | Parameterized writes and safe escaping. |
| Malformed packets and maps | Buffer overflows, truncated packet crashes, unbounded container recursion. | Strict length and depth checks; drops malformed sessions. |
| Economy dupes | Non-atomic saves in trades, houses, bank, mail, and guild wars. | Single atomic SQL transaction with rollback on error. |
| House item loss | Movable items inside removed fixed containers vanished on boot. | Rescues items to house tile or depot, or safely quarantines the house. |
| Reload and math crashes | Broken reloads, divide-by-zero items, NPC/teleport loops crashed the server. | Keeps previous config on failed reload; breaks loops safely. |
| Bans and GM privacy | Stale runtime ban checks; invisible monsters and Ghost Mode GMs leaked. | Revalidates persisted bans and enforces visibility checks everywhere. |
| Admin and IP protection | Admin/Manager open to remote peers; IP rate tables grew forever. | Restricts Admin/Manager to `127.0.0.1` and bounds IP tracking tables. |
| Combat, frags, and loot | Short 84600 s frag day, false Red Skull cases, floor sight bugs. | Uses 86400 s days, accurate skull rules, and floor visibility checks. |
| Commands, logs, and accents | Broken `/attr` order, `/reload mods`, missing log folders, broken UTF-8 accents. | Fixes `/attr` and `/reload`, creates `logs/talkactions/`, converts Latin-1 safely. |

<a id="otx2-and-tfs-037"></a>

## Current limits: OTX2 and TFS 0.3.7

- **TFS 0.3.7:** selected [opt-in features](/en/docs/migration/#native-and-opt-in-features) (Cast, monster field behavior) are covered by automated tests; full 0.3.7 datapack validation is still pending.
- **OTX2:** selected opt-in `config.lua` keys are available; full OTX2 datapack compatibility is not validated yet.

## Account websites

See [Account websites](/en/docs/migration/#account-websites) for validated setups with MyAAC + Gesior Shop System, Gesior2012, and Znote AAC (`TFS_03`).

## Text encoding

Official 8.60 clients use ISO-8859-1 (Latin-1), covering Portuguese, Spanish, French, and German accents. UTF-8 OTClient builds also render Polish, Russian, and CJK text.

- `clientEncoding = "latin1"` (default for new configs): converts UTF-8 text and accented names to Latin-1 while preserving legacy Latin-1 bytes.
- `clientEncoding = "raw"` (default when omitted in existing configs): preserves bytes verbatim for legacy datapacks or UTF-8 OTClient servers.

Always test encoding changes on a copy first using [Migrating from TFS 0.4](/en/docs/migration/#prepare-and-validate-a-copy).
