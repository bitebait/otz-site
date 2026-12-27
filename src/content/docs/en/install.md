---
title: "Installation"
description: "Download, verify, and start OTZ on Windows, Linux, macOS, or Docker."
lang: "en"
sidebar:
  label: "Installation"
---

<!-- source: docs/en/INSTALL.md -->

Use your own 8.60 client for the first login.

## Download OTZ

Download the package for your system from [GitHub Releases](https://github.com/bitebait/otz/releases/latest) and extract it to a writable folder. The archive includes the executable, `config.lua.dist`, a minimal test datapack, `mods/`, and SQL schemas.

| System | Archive suffix |
|---|---|
| Windows x86-64 | `windows-amd64.zip` |
| Linux x86-64 / ARM64 | `linux-amd64.tar.gz`, `linux-arm64.tar.gz` |
| macOS Intel / Apple Silicon | `macos-amd64.tar.gz`, `macos-arm64.tar.gz` |

### Verify the archive

Compare the archive SHA-256 hash against `SHA256SUMS.txt` before running it:

| System | Command |
|---|---|
| Linux | `sha256sum -c SHA256SUMS.txt --ignore-missing` |
| macOS | `shasum -a 256 <archive>` |
| Windows PowerShell | `Get-FileHash -LiteralPath '<archive>' -Algorithm SHA256` |

On macOS and Windows, compare the printed hash against `SHA256SUMS.txt` and redownload if it differs. Windows SmartScreen may warn on unsigned binaries; keep it enabled and optionally verify GitHub provenance:

```sh
gh attestation verify '<archive>' --repo bitebait/otz
```

### Build from source

Install Git and the Go version listed in [go.mod](https://github.com/bitebait/otz/blob/main/go.mod), then clone and build:

```sh
git clone https://github.com/bitebait/otz.git
cd otz
```

| System | Build command | Output |
|---|---|---|
| Linux / macOS | `./build.sh` or `make build` | `./otz` |
| Windows | `.\build.bat` | `.\otz.exe` |

## Local test with SQLite

Before starting a local test, keep TCP ports `7171` and `7172` blocked at the firewall or bind OTZ to loopback only. The starter template enables Account Manager (`1` / `1`).

**Linux or macOS**

```bash
TFS_FORCE_LOOPBACK=1 ./otz
```

**Windows (PowerShell)**

```powershell
$env:TFS_FORCE_LOOPBACK = '1'
.\otz.exe
```

When ports are blocked at the firewall, you can also run `./otz` directly or double-click `otz.exe` on Windows (on a startup error, the window stays open so you can read the message).

Without `--config`, OTZ creates `config.lua` from `config.lua.dist` and initializes `theforgottenserver.s3db` from `schemas/sqlite.sql` if missing. To create a SQLite database at a custom path without overwriting existing files, run `./otz --init-sqlite local.s3db` and update `sqlFile`.

Connect your 8.60 client to `127.0.0.1:7171` and log in with account `1` and password `1`.

## MySQL or MariaDB

For a new server, import `schemas/mysql.sql` into an empty database and create a dedicated database user for OTZ. Copy `config.lua.dist` to `config.lua`, set `sqlType = "mysql"`, and fill in `sqlHost`, `sqlPort`, `sqlDatabase`, `sqlUser`, and `sqlPass`.

For an existing TFS 0.4 database, follow [Migrating from TFS 0.4](/en/docs/migration/).

## External account website (AAC)

OTZ runs the server engine only and shares MySQL or MariaDB (`schemas/mysql.sql`) with [tested AACs](/en/docs/migration/#account-websites).

### Quick example with MyAAC

1. Using the MySQL or MariaDB database set up above, configure `config.lua` (disable the in-game Account Manager and align password hashing and status timeout):

```lua
accountManager = false
sqlType = "mysql"
sqlHost = "127.0.0.1"
sqlPort = 3306
sqlUser = "otz"
sqlPass = "<your_db_password>"
sqlDatabase = "forgottenserver"
encryptionType = "bcrypt"
statusTimeout = 5000
```

2. In MyAAC (`config.local.php`), point `server_path` to your OTZ folder so MyAAC reads `config.lua` and `data/`:

```php
<?php
$config['server_path'] = '/srv/otz/';
$config['client'] = '860';
$config['character_towns'] = [1];
```

Use MyAAC's installer to create vocation sample characters (`Sorcerer Sample`, `Druid Sample`, `Paladin Sample`, `Knight Sample`) and verify them in **Admin Panel -> Settings -> Create Character**. Before opening to players, change or remove account `1`/`1`, serve the site over HTTPS, keep port `3306` closed, and run `./otz --check`.

For Docker Compose with an AAC, see [Operations and Docker](/en/docs/operations/#use-an-external-account-website-aac).

## Read-only check (`--check`)

Run `./otz --check` (`.\otz.exe --check` on Windows) to validate config, map, items, Lua scripts, SQL tables and text encoding in read-only mode without opening ports. Use `--help` for all flags.

For every supported key and default value, see the [config.lua Reference](/en/docs/configuration/).

Ready to open the server to players? Continue to [Operations and Docker](/en/docs/operations/).
