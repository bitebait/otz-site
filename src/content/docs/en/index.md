---
title: "OTZ documentation"
description: "Install, migrate, configure and run an OpenTibia 8.60 server on OTZ with legacy TFS 0.4 datapacks (r3749 to r3973 + opt-ins)."
lang: "en"
sidebar:
  label: "Overview"
---

<!-- source: docs/README.md -->

OTZ is the definitive modern solution for 8.60 servers, compatible with legacy datapacks (TFS 0.4, revs r3749 to r3973, and opt-ins). Your datapack stays untouched so you can test on a copy and roll back whenever you want. Follow this path to go from a local test to a live server:

1. [Installation](/en/docs/install/): download OTZ, verify the archive, and run a local test.
2. [Migrating from TFS 0.4](/en/docs/migration/): validate a copy of your datapack, database, and AAC with `--check`.
3. [Upgrading OTZ](/en/docs/upgrading/): update safely between OTZ versions with backup and rollback steps.
4. [Compatibility](/en/docs/compatibility/): check validated TFS 0.4 revisions, SQLite, MySQL and MariaDB support, built-in safeguards, and current limits (OTX2 and 0.3.7).
5. [Operations and Docker](/en/docs/operations/): deploy with Docker Compose or `systemd`, configure backups, and monitor `/metrics`.
6. [config.lua Reference](/en/docs/configuration/): all 318 keys, 20 legacy aliases, CLI flags and `/reload config` support.
7. [Security](/en/docs/security/): protect your server and report vulnerabilities privately.
8. [Contributing](/en/docs/contributing/): build from source, run tests, and submit improvements.
