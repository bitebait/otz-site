---
title: "Contributing"
description: "Build OTZ from source, run tests and local benchmarks, and submit improvements."
lang: "en"
sidebar:
  label: "Contributing"
---

<!-- source: CONTRIBUTING.md -->

Follow the [code of conduct](https://github.com/bitebait/otz/blob/main/CODE_OF_CONDUCT.md) when participating. Coding agents should also read [AGENTS.md](https://github.com/bitebait/otz/blob/main/AGENTS.md) (also imported by [CLAUDE.md](https://github.com/bitebait/otz/blob/main/CLAUDE.md)); the same engineering, testing, and compatibility standards apply to AI-assisted contributions.

For large changes, open an issue first to discuss scope before coding.

## Build and test

You only need the Go toolchain listed in [go.mod](https://github.com/bitebait/otz/blob/main/go.mod), with no C++ build environment required.

```sh
go build ./cmd/otz
go test ./...
go test -race ./...
```

Format Go code with `gofmt -s` and run `go vet ./...`. Add a regression test for every bug fix, keep tests deterministic, and justify any new dependency (license must be compatible with `GPL-3.0-or-later` and listed in [NOTICE](https://github.com/bitebait/otz/blob/main/NOTICE)).

## Local Docker checks

Copy `.env.example` to `.env` and set `OTZ_DB_PASSWORD`. On Linux and macOS, run `chmod 600 .env` before you edit it. From the repository root, on Linux, macOS or Windows:

```bash
docker compose -f docker-compose.local.yml up -d --build
```

This starts a local OTZ and MariaDB test stack on `127.0.0.1:7171`. Stop while keeping the database with:

```bash
docker compose -f docker-compose.local.yml stop
```

To run an end-to-end disposable container check on Linux, run `bash deploy/docker-smoke.sh`.

## Local benchmarks

Run microbenchmarks from the repository root on an idle machine using the same Go toolchain and settings across both revisions:

```sh
make bench > before.txt
make bench > after.txt
benchstat before.txt after.txt
```

For end-to-end measurements, run OTZ on loopback with a copy of your datapack and database and set `metricsListen = "127.0.0.1:9090"`. Collect Prometheus samples from `http://127.0.0.1:9090/metrics` with the same load and roster on both versions, then compare memory use, memory pauses (GC) and task duration percentiles:

```text
histogram_quantile(0.99, sum by (le) (rate(tfs_dispatch_task_duration_seconds_bucket[1m])))
```

Always record the revision, datapack, database engine, CPU, Go version, and scenario alongside any benchmark result.

## Compatibility and documentation

- Keep protocol 8.60, datapack, `config.lua`, SQL schema, and Lua API behavior compatible with TFS 0.4.
- Document intentional fixes or behavior differences in the [compatibility matrix](https://github.com/bitebait/otz/blob/main/scripts/compat/MATRIX.md) and update `CHANGELOG.md` for user-visible changes.
- Keep secrets, `.env` files, real databases, and proprietary assets out of commits and issues.
- Help with guides, translations (EN, ES, PT-BR), and bug reports on [GitHub Issues](https://github.com/bitebait/otz/issues). Report security issues privately via [Security](/en/docs/security/).

Contributions are licensed under [GPL-3.0-or-later](https://github.com/bitebait/otz/blob/main/LICENSE).
