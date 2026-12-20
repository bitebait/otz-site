---
title: "Compatibility"
description: "Validated legacy TFS 0.4 revisions (r3749 to r3973), opt-in config.lua features, SQLite, MySQL and MariaDB support, AAC websites and built-in safeguards."
lang: "en"
sidebar:
  label: "Compatibility"
---

<!-- source: docs/en/COMPATIBILITY.md -->

OTZ is the definitive modern solution for 8.60 servers, compatible with legacy datapacks (TFS 0.4, revs r3749 to r3973, and opt-ins). Your files stay untouched so you can validate a copy with `--check` and roll back whenever you want; r3777 is the reference for datapacks, config.lua, SQL schemas and the Lua API (1,499/1,500 tracked matrix items and 399 Lua APIs).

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

## Built-in stability and safeguards

OTZ preserves 8.60 gameplay while focusing on security, atomic persistence, and runtime stability.

| Area | How OTZ handles it |
|---|---|
| Lua input isolation | Treats player input in books, reports, opcodes, talkactions, and NPCs strictly as text, never executable code. |
| SQL queries and escaping | Uses parameterized engine writes and safe escaping, including SQLite and LIKE wildcards. |
| Packet and map validation | Enforces strict length, item math, and container depth checks, dropping malformed sessions cleanly. |
| Atomic economy saves | Commits trades, house sales, bank transfers, offline mail, and guild wars in a single SQL transaction with rollback on error. |
| House item preservation | Recovers movable items from removed fixed containers to the house tile or depot, or isolates the house safely. |
| Safe reloads and loops | Keeps the previous configuration if a reload fails and breaks teleport or NPC loops safely. |
| Bans and visibility | Revalidates persisted bans against the database and enforces visibility checks for invisible creatures and Ghost Mode. |
| Admin and IP limits | Restricts Admin and Manager protocols to 127.0.0.1 by default and bounds per-IP tracking tables. |
| Combat, frags, and sight | Applies 86400 s frag days, consistent skull rules, and multi-floor visibility checks. |
| Commands, logs, and encoding | Validates /attr and /reload mods, creates logs/talkactions/ automatically, and converts Latin-1 accents safely. |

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
