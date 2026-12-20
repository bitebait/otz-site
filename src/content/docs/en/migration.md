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

## Migrate a TFS 0.4 server in 5 steps

Choose the checklist for your operating system. Always run the full sequence on a staging copy before switching a live server.

### Linux

1. **Back up and prepare a staging copy.** Stop the current server and pause AAC writes (finish any pending SQLite WAL checkpoint). Copy your database, `config.lua`, `data/` (keeping the `.otbm` map with its house and spawn files) and `mods/` (create an empty `mods/` if unused) into a separate folder, then extract the verified Linux package (`linux-amd64` or `linux-arm64`, checked with `sha256sum -c SHA256SUMS.txt --ignore-missing`) into that folder.
2. **Point `config.lua` to the staging database.** Keep your current `encryptionType` and update `sqlType` (`"sqlite"` or `"mysql"`) and database credentials to target the copy. Use `sqlHost = "127.0.0.1"` for TCP (on Linux, `"localhost"` connects through a Unix socket).
3. **Align filename case when moving from Windows.** Linux filesystems are case-sensitive. Run `./otz --check --fix-case --config config.lua` in an interactive terminal to preview and confirm each filename rename one by one (check folder names first and avoid symlinks inside `dataDirectory`).
4. **Validate in read-only mode (`--check`).** Run:

```bash
./otz --check --config config.lua
```

Resolve any reported errors and review warnings until the command exits with code `0`.

5. **Start on loopback and test.** Launch the staging copy bound to loopback:

```bash
TFS_FORCE_LOOPBACK=1 ./otz --config config.lua
```

Connect your 8.60 client to `127.0.0.1:7171` and test login, character creation, combat, save, clean shutdown, restart, inventory, Depot, houses, guilds and AAC flows before moving to production.

### Windows

1. **Back up and prepare a staging copy.** Stop the current server and pause AAC writes (finish any pending SQLite WAL checkpoint). Copy your database, `config.lua`, `data/` (keeping the `.otbm` map with its house and spawn files) and `mods/` (create an empty `mods/` if unused) into a separate folder, then extract `windows-amd64.zip` (verified with `Get-FileHash` against `SHA256SUMS.txt`) into that folder.
2. **Point `config.lua` to the staging database.** Keep your current `encryptionType` and set `sqlType` (`"sqlite"` with `sqlFile`, or `"mysql"` with `sqlHost = "127.0.0.1"`, `sqlPort`, `sqlDatabase`, `sqlUser` and `sqlPass`). On Windows, `localhost` also uses TCP on `127.0.0.1`.
3. **Validate in read-only mode (`--check`).** Open PowerShell in the staging folder and run:

```powershell
.\otz.exe --check --config config.lua
```

Resolve any reported errors and review warnings until the command exits with code `0`.

4. **Start on loopback in PowerShell.** Keep external access closed while validating the staging copy:

```powershell
$env:TFS_FORCE_LOOPBACK = '1'
.\otz.exe --config config.lua
```

Running `otz.exe` by double-click requires TCP ports `7171` and `7172` closed in the firewall.

5. **Verify gameplay, save and AAC.** Connect your 8.60 client to `127.0.0.1:7171` and test login, character creation, combat, save, clean shutdown, restart, inventory, Depot, houses, guilds and AAC flows before opening to players.

### macOS / Docker

1. **Back up and place your datapack copy.** Stop the current server and pause AAC writes. For native macOS, copy your database, `config.lua`, `data/` (with the `.otbm` map, house and spawn files) and `mods/` into a staging folder alongside the extracted `macos-amd64` or `macos-arm64` binary (verified with `shasum -a 256` against `SHA256SUMS.txt`). For Docker Compose (works identically on macOS, Linux and Windows), copy your `data/` and `mods/` into a staging clone of the OTZ repository.
2. **Configure `.env` (Docker) or `config.lua` (native macOS).** In Docker Compose, copy `.env.example` to `.env` and set `OTZ_DB_PASSWORD` (on macOS and Linux, run `chmod 600 .env` before editing); review `mapName` and `encryptionType` for your staging config, or set `OTZ_CONFIG_FILE` with `docker-compose.loopback.yml` as shown in [Operations and Docker](/en/docs/operations/#docker-compose-vps). On native macOS, point `config.lua` to your staging database using `sqlHost = "127.0.0.1"` for TCP.
3. **Start the local loopback stack.** In Docker Compose, run one command per line from the repository root (if `.env` pins a published `OTZ_IMAGE` tag, comment it out before `--build`, or pull with `docker compose -f docker-compose.local.yml pull otz` and start with `--no-build`):

```bash
docker compose -f docker-compose.local.yml up -d --build
docker compose -f docker-compose.local.yml logs --tail=100
```

If you are migrating an existing SQL dump into Docker, import it into the `mariadb` service instead of reapplying `schemas/mysql.sql` over player data. On native macOS, skip to Step 4 first so `--check` runs before boot.

4. **Run the read-only check (`--check`).** Validate config, map, items, Lua scripts and SQL tables:

```bash
docker compose -f docker-compose.local.yml run --rm otz --check --config=/etc/otz/config.lua
```

On native macOS, run `./otz --check --config config.lua`. Resolve any reported errors and review warnings until exit code `0`.

5. **Test gameplay, AAC and clean stop.** On native macOS, start on loopback with `TFS_FORCE_LOOPBACK=1 ./otz --config config.lua`. Connect your 8.60 client to `127.0.0.1:7171` to verify login, combat, save, inventory, Depot, houses, guilds and AAC flows. In Docker Compose, stop cleanly while keeping database data with:

```bash
docker compose -f docker-compose.local.yml stop
```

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
