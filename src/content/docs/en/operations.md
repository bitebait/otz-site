---
title: "Operations and Docker"
description: "Run OTZ on a VPS with Docker Compose or systemd, configure firewall rules, backups, and monitoring."
lang: "en"
sidebar:
  label: "Operations and Docker"
---

<!-- source: docs/en/OPERATIONS.md -->

This guide covers running OTZ in production with Docker Compose or `systemd`. Deployment files live in `deploy/` in the repository. For local tests, see [Installation](/en/docs/install/).

## Production profile

`deploy/config.production.lua` adds production protections without changing your map, database, or public IP. Docker Compose loads it after `config.lua`; on native installs, append the options you want to `config.lua`. The full list of keys, defaults and CLI flags is in the [config.lua Reference](/en/docs/configuration/).

| Area | Key options | Purpose |
|---|---|---|
| Network limits | `maxPacketsPerSecond`, `maxConnectionsPerIP`, `maxConnections`, `firstPacketTimeoutMs`, `readTimeoutMs`, `writeTimeoutMs`, `loginBlockSameProtocol` | Caps per-session packet rate, IP concurrency and handshake deadlines, blocks an IP across all protocols, and limits concurrent logins per IP. |
| Account Manager | `accountManager`, `accountManagerMaxAccountsPerIP`, `accountManagerWindowSeconds` | The profile keeps Account Manager on (`accountManager = true`, 5 new accounts per IP per hour). Set `accountManager = false` when an AAC handles registration. |
| Names and outfits | `reservedNamePatterns`, `forbiddenNames`, `deletePlayersWithMonsterName`, `enforceOutfitColorMax`, `inviteExhaustMs` | Blocks reserved and monster names, rejects invalid outfit colors and throttles party invites. |
| Tile limits | `tileLimit`, `protectionTileLimit`, `houseTileLimit` | Caps item stacks on regular, protection, and house tiles. |
| Passwords | `encryptionType = "bcrypt"`, `bcryptUpgradeOnLogin`, `bcryptLegacyType` | Stores new passwords with `bcrypt` and upgrades legacy hashes on login. |
| Monitoring | `metricsListen`, `enablePprof`, `slowScriptThresholdMs`, `slowTickThresholdMs` | Enables loopback `/metrics` and logs slow Lua callbacks or ticks. |
| PROXY protocol | `proxyProtocol`, `proxyTrustedCIDRs` | Optional; enable only behind a trusted proxy or DDoS shield. |

### Passwords

Before enabling `bcrypt` on an existing database, confirm your AAC supports `bcrypt` and `accounts.password` holds at least 60 characters. Back up first. If `server_config.encryption` is absent, set `bcryptLegacyType` before enabling `bcryptUpgradeOnLogin`.

### Connection and flood limits

- Raise `maxConnectionsPerIP` if players share a public IP (NAT or LAN).
- Connection-rate and Account Manager quota tables are capped at 65,536 tracked IPs so a flood cannot grow them without limit.
- Pair `proxyProtocol = true` with an explicit `proxyTrustedCIDRs` list behind a proxy, and use your provider's network filtering for volumetric floods.

## Local test with Docker Compose

Copy `.env.example` to `.env` and set `OTZ_DB_PASSWORD`. On Linux and macOS, run `chmod 600 .env` before you edit it. From the repository root, the same commands work on Linux, macOS and Windows:

```bash
docker compose -f docker-compose.local.yml up -d --build
docker compose -f docker-compose.local.yml logs --tail=100
docker compose -f docker-compose.local.yml stop
docker compose -f docker-compose.local.yml down
```

Connect your 8.60 client to `127.0.0.1:7171`. `logs` shows startup, `stop` pauses while keeping the database, and `down` removes containers and networks. If this `.env` also pins a published `OTZ_IMAGE` tag, comment that line out before `up -d --build` so the local build does not retag the published image.

## Docker Compose (VPS)

Test the Compose stack bound to loopback (`127.0.0.1`) until you secure or remove the initial Account Manager (`1`/`1`).

1. Copy `.env.example` to `.env` and set `OTZ_DB_PASSWORD`. On Linux and macOS, run `chmod 600 .env` before you edit it.
2. Set `OTZ_PUBLIC_IP` (use `127.0.0.1` for initial check, then your VPS public IP).
3. Copy `docker-compose.yml` to `docker-compose.loopback.yml`, prefix both OTZ ports with `127.0.0.1:` and test:

```bash
docker compose -f docker-compose.loopback.yml config --no-interpolate
docker compose -f docker-compose.loopback.yml up -d --build
docker compose -f docker-compose.loopback.yml ps
docker compose -f docker-compose.loopback.yml logs --tail=100
```

4. Run a read-only check inside the container if desired:

```bash
docker compose run --rm otz --check --config=/etc/otz/config.lua
```

5. After securing account `1`/`1` and configuring the firewall, set your public IP in `.env` and run `docker compose up -d` on the original `docker-compose.yml`.

The Compose setup runs OTZ as non-root (`UID 65532`) with `./data` and `./mods` mounted read-only, keeps MariaDB on an internal network (port `3306` is never published), and waits up to five minutes (`stop_grace_period: 5m`) for clean saves on stop.

Instead of building on the VPS with `--build`, you can pull the official GitHub Container Registry image pinned to a release tag (`ghcr.io/bitebait/otz:v0.2.0`; avoid `:latest` in production).

| `.env` variable | Purpose |
|---|---|
| `OTZ_PUBLIC_IP` | Public IP advertised to clients (required). |
| `OTZ_DB_PASSWORD` | Database password (required; single-quote special characters). |
| `OTZ_LOGIN_PORT`, `OTZ_GAME_PORT` | Login and game ports (default `7171`, `7172`). |
| `OTZ_CONFIG_FILE` | Base config path (default `./config.lua.dist`). |
| `OTZ_IMAGE` | Optional published image tag or digest (`ghcr.io/bitebait/otz:v0.2.0`). Default: build `otz:local`. |
| `OTZ_PRODUCTION_CONFIG` | Optional custom production profile path. |
| `OTZ_GOMEMLIMIT`, `MARIADB_BUFFER_POOL`, `MARIADB_MAX_CONNECTIONS` | Memory and connection budgets. |

### Memory by VPS size

Starting points for a small datapack (leave headroom for OS and map size):

| VPS RAM | `OTZ_GOMEMLIMIT` | `MARIADB_BUFFER_POOL` | `MARIADB_MAX_CONNECTIONS` |
|---|---|---|---|
| 2 GB | `768MiB` | `192M` | `40` |
| 4 GB | `2048MiB` | `384M` | `60` |
| 8 GB | `4096MiB` | `768M` | `100` |

Measure live memory peaks and memory pauses (GC) under your real map and player load, then adjust `OTZ_GOMEMLIMIT` in small steps if needed. The sample `.env` sets `OTZ_GOMEMLIMIT=768MiB`. Comment that line out, and leave `GOGC` and `GOMEMLIMIT` unset, to let OTZ tune GC once after startup when live memory passes 768 MiB (floor 60).

### Common Docker commands

| Task | Command |
|---|---|
| Status | `docker compose ps` |
| Logs | `docker compose logs --tail=100` |
| Clean stop and save | `docker compose stop` |
| Update (local build) | `docker compose up -d --build` after a backup. |
| Update (published image) | Set `OTZ_IMAGE`, then run `docker compose pull otz` and, on the next line, `docker compose up -d --no-build`. See [Upgrading OTZ](/en/docs/upgrading/) after the backup. |

### Use an external account website (AAC)

Attach your AAC container to the Compose backend network (`<project>_backend`) with its own database user on `mariadb:3306`. Keep `3306` closed to the internet, serve the AAC over HTTPS, set `accountManager = false`, match `encryptionType`, mount `./data` read-only for the site, and set website status polling at or above `statusTimeout` (default `5000` ms).

## Linux without Docker (`systemd`)

Run OTZ as a dedicated unprivileged user (never as `root`):

1. Create user `otz` and working directory `/var/lib/otz` containing `data/`, `mods/`, and your SQLite DB (if used). Place config at `/etc/otz/config.lua`.
2. Copy the binary to `/usr/local/bin/otz` and `deploy/otz.service` to `/etc/systemd/system/otz.service`.
3. Validate as user `otz`: `otz --check --config=/etc/otz/config.lua`.
4. Reload and enable: `sudo systemctl daemon-reload && sudo systemctl enable --now otz`.

The sample unit sets `LimitNOFILE=65535` and `TimeoutStopSec=300s` for clean saves. Never stop OTZ with `kill -9`.

## Network and firewall

- Expose only TCP `7171` (login), TCP `7172` (game), and SSH (key auth).
- Never expose `3306` (database) or `9090` (metrics).
- Never leave `TFS_FORCE_LOOPBACK=1` set in production.

## Backups

`deploy/backup-safe.sh` takes consistent online backups for SQLite (`sqlite3`) or InnoDB MariaDB (`mariadb-dump` with a `.cnf` options file so passwords stay off the command line):

```bash
deploy/backup-safe.sh sqlite  /var/lib/otz/theforgottenserver.s3db /backups/otz-$(date +%F).s3db
deploy/backup-safe.sh mariadb /etc/otz/backup.cnf forgottenserver  /backups/otz-$(date +%F).sql
```

`deploy/backup-safe.sh` is for Linux and macOS hosts with Bash. With Docker Compose on Linux, macOS and Windows, run `docker compose stop otz` so MariaDB stays up, then dump with one command per line. To copy the volume offline, run `docker compose stop` instead of these commands:

```bash
docker compose exec mariadb mariadb-dump --single-transaction --routines --triggers --result-file=/tmp/otz.sql -u otz -p forgottenserver
docker compose cp mariadb:/tmp/otz.sql ./otz.sql
docker compose exec mariadb rm -f /tmp/otz.sql
```

On Linux and macOS, restrict dump permissions with `chmod 600 ./otz.sql`.

For MySQL, keep `mysqldump`. Automate daily backups (cron or systemd timer), copy them off the VPS, include `config.lua`, `data/`, and `mods/`, and periodically test restores.

## Monitoring

Set `metricsListen = "127.0.0.1:9090"` for loopback-only diagnostics:

- `GET /healthz`: simple liveness check.
- `GET /metrics`: Prometheus metrics covering world saves (`tfs_world_save_total`, save phase durations), Go memory and memory pauses (GC) (`tfs_go_memory_managed_bytes`, `tfs_go_gc_heap_live_bytes`, `tfs_go_gc_pause_seconds`), scheduler latency, and task durations (`tfs_dispatch_task_duration_seconds`).
- `deploy/grafana-dashboard.json`: ready-to-import Grafana dashboard.
- `slowScriptThresholdMs` and `slowTickThresholdMs`: log slow Lua callbacks and ticks.

On a native install, read remote metrics through an SSH tunnel (`ssh -L 9090:127.0.0.1:9090 user@vps`) instead of opening port `9090`. In Docker Compose that port stays on the container loopback and is not published, so the collector has to share the OTZ container network. Keep `enablePprof = false` outside targeted diagnostics.

## Clean shutdown

`SIGTERM` and `Ctrl+C` drain queued work and save players, houses, and the world before exiting (`0` on success, `1` if save fails). Wait for exit and check the save log before copying database files.

Report vulnerabilities privately via [Security](/en/docs/security/).
