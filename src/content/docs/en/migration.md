---
title: "Migrating from TFS 0.4"
description: "Validate a copy of your TFS 0.4 datapack, database, and AAC website with OTZ."
lang: "en"
sidebar:
  label: "Migrating from TFS 0.4"
---

<!-- source: docs/en/MIGRATION.md -->

OTZ targets TFS 0.4 (`r3777` reference, with four tested revisions in [Compatibility](/en/docs/compatibility/#tfs-04-datapacks)). Always test on a **copy** of your datapack and database before moving a live server. If you are coming from OTX2, review [current OTX2 and TFS 0.3.7 compatibility](/en/docs/compatibility/#otx2-and-tfs-037) first.

## Prepare and validate a copy

1. **Back up and copy.** Stop the game server and pause AAC writes. Copy your database, `config.lua`, `data/`, and `mods/` into a separate test folder. For SQLite, finish any pending WAL checkpoint before copying.
2. **Keep layout intact.** Keep the `.otbm` map together with its house and spawn files. Create an empty `mods/` folder if you do not use mods.
3. **Run `--check` (read-only).** Point `sqlType` and database credentials in `config.lua` to the test copy and run:

```bash
./otz --check --config config.lua
```

On Windows PowerShell, run `.\otz.exe --check --config config.lua`. Fix errors and review warnings (including missing SQL tables from optional scripts or AAC plugins). Exit code `0` means no errors; `1` means errors were found.

On Linux, filenames are case-sensitive. When migrating from Windows, run `./otz --check --fix-case` in an interactive terminal to preview and confirm filename case renames one by one. Check directory names first and keep `dataDirectory` free of symbolic links.

4. **Start and test.** Run `./otz --config config.lua` on the staging copy. Test login, character creation, combat, save, clean shutdown, restart, inventory, depot, houses, guilds, and AAC flows.

> **Import `schemas/mysql.sql` or `schemas/sqlite.sql` only into a new, empty database.** Never reapply them to a database that already has player data.

## Database settings

- **SQLite:** set `sqlType = "sqlite"` and point `sqlFile` to the copied database (folder must be writable). Use `./otz --init-sqlite` only for a new database.
- **MySQL / MariaDB:** set `sqlType = "mysql"` with `sqlHost`, `sqlPort`, `sqlDatabase`, `sqlUser`, and `sqlPass`. Keep strict SQL mode enabled and `max_allowed_packet` at or above 16 MiB when house storage is active.

On Linux, `sqlHost = "localhost"` uses a Unix socket; use `127.0.0.1` for TCP or the database service name (`mariadb`) inside Docker Compose. On Windows, `localhost` uses TCP on `127.0.0.1`.

### Text keys in Lua storage

Lua creature and global storage accept text keys (up to 32 UTF-8 characters) alongside numeric keys. Existing integer columns keep numeric keys in place and store text keys in auxiliary InnoDB tables (`otz_player_storage_text`, `otz_global_storage_text`). Base tables (`player_storage`, `global_storage`) must also use InnoDB for text keys. Stop all writing OTZ instances before editing auxiliary text storage tables directly.

## Passwords

Keep your current `encryptionType` while validating the migration. Confirm that your AAC uses the same hash mode and salt format before reopening registrations. To switch to `bcrypt` with automatic upgrade on login, see [Operations and Docker](/en/docs/operations/#passwords).

## Native and opt-in features

Stock TFS 0.4 features and Cast are on by default. TFS 0.3.7, OTX2 and extra OTZ options stay off until you add them to `config.lua`. When `encryptionType` is omitted, the engine default is `"sha1"` (`config.lua.dist` ships `"plain"` for local tests; the production profile uses `"bcrypt"`). See the [config.lua Reference](/en/docs/configuration/) for every key and default, then run `./otz --check` after editing.

## Client text encoding

New configs from `config.lua.dist` use `clientEncoding = "latin1"`. An existing `config.lua` that omits the key keeps `"raw"`. See [Text encoding](/en/docs/compatibility/#text-encoding).

## Account websites

Validated on MySQL and MariaDB (strict mode). Test your PHP pages and forms in your staging setup.

| AAC | Status | Notes |
|---|---|---|
| MyAAC + Gesior Shop | Tested | Registration, login, shop, rankings, and bans validated end to end. |
| Gesior2012 (`r3703+`) | Tested | Login validated; ensure integer `accounts.email_new_time` and PHP `bcmath`. |
| Znote AAC (`TFS_03`) | Tested | Registration, login, rankings, and bans validated; match town IDs to your map. |

For detailed revision notes, see the [technical reference matrix](https://github.com/bitebait/otz/blob/main/scripts/compat/MATRIX.md).

## Upgrading from an older version

Already running OTZ and moving to a newer release (such as `v0.1.0` to `v0.2.0`)? Follow the dedicated [Upgrading OTZ](/en/docs/upgrading/) guide for backup steps, version-specific notes and safe rollback.

## Troubleshooting

| # | Symptom | Cause | Fix |
|---|---|---|---|
| 1 | DB connection fails with `sqlHost = "localhost"` | Linux uses Unix socket; Docker resolves to the container itself. | Use `127.0.0.1` for TCP or `mariadb` in Docker Compose. |
| 2 | AAC login or signup fails (`1054 / 42S22`) | Schema or password hash mismatch. | Check columns on a copy and align `encryptionType` with the AAC. |
| 3 | `--check` reports missing `mods/` | `mods/` folder does not exist. | Create an empty `mods/` folder or copy yours. |
| 4 | `Unable to load items (OTB)!` | Missing or mismatched `items.otb` and `items.xml`. | Copy both files together into `<dataDirectory>items/`. |
| 5 | Map not found | `.otbm` missing from `world/` or wrong `mapName`. | Place map, house, and spawn files in `world/` and check `mapName`. |
| 6 | Outside clients cannot connect | `TFS_FORCE_LOOPBACK=1` is still set, or ports are blocked. | Unset `TFS_FORCE_LOOPBACK`, set public `ip`, and allow TCP `7171`/`7172`. |
| 7 | `proxyTrustedCIDRs` startup error | `proxyProtocol = true` with no trusted proxy list. | Add your proxy CIDRs or disable `proxyProtocol`. |
| 8 | House quarantined on boot | Missing tile or item definition after map or OTB edit. | Check boot log for house ID, fix data on a copy, and restart. |
