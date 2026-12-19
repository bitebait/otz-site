---
title: "Contribuir"
description: "Compila OTZ desde el código fuente, ejecuta pruebas y benchmarks locales y envía mejoras."
lang: "es"
sidebar:
  label: "Contribuir"
---

Sigue el [código de conducta](https://github.com/bitebait/otz/blob/main/CODE_OF_CONDUCT.md) al participar. Los agentes de código también deben leer [AGENTS.md](https://github.com/bitebait/otz/blob/main/AGENTS.md) (también importado por [CLAUDE.md](https://github.com/bitebait/otz/blob/main/CLAUDE.md)); los mismos estándares de ingeniería, pruebas y compatibilidad se aplican a contribuciones asistidas por IA.

Para cambios amplios, abre un issue antes para acordar el alcance.

## Compilar y probar

Solo necesitas la versión de Go indicada en [go.mod](https://github.com/bitebait/otz/blob/main/go.mod), sin entorno de compilación C++.

```sh
go build ./cmd/otz
go test ./...
go test -race ./...
```

Formatea el código Go con `gofmt -s` y ejecuta `go vet ./...`. Añade una prueba de regresión por cada corrección, mantén pruebas deterministas y justifica cualquier dependencia nueva (su licencia debe ser compatible con `GPL-3.0-or-later` y figurar en [NOTICE](https://github.com/bitebait/otz/blob/main/NOTICE)).

## Pruebas locales con Docker

Copia `.env.example` a `.env` y define `OTZ_DB_PASSWORD`. En Linux y macOS, ejecuta `chmod 600 .env` antes de editarlo. Desde la raíz del repositorio, en Linux, macOS o Windows:

```bash
docker compose -f docker-compose.local.yml up -d --build
```

Esto levanta OTZ y MariaDB solo en `127.0.0.1:7171`. Detén conservando la base con:

```bash
docker compose -f docker-compose.local.yml stop
```

En Linux puedes ejecutar una prueba de humo desechable con `bash deploy/docker-smoke.sh`.

<a id="local-benchmarks"></a>

## Benchmarks locales

Ejecuta los microbenchmarks desde la raíz del repositorio en una máquina libre con la misma toolchain de Go y la misma configuración en ambas revisiones:

```sh
make bench > before.txt
make bench > after.txt
benchstat before.txt after.txt
```

Para mediciones de extremo a extremo, inicia OTZ en loopback con una copia de tu datapack y base de datos y define `metricsListen = "127.0.0.1:9090"`. Recopila muestras Prometheus de `http://127.0.0.1:9090/metrics` con la misma carga y las mismas cuentas en ambas versiones, y compara memoria, pausas de memoria (GC) y percentiles de duración de las tareas:

```text
histogram_quantile(0.99, sum by (le) (rate(tfs_dispatch_task_duration_seconds_bucket[1m])))
```

Anota siempre revisión, datapack, motor de base de datos, CPU, versión de Go y escenario junto a cada resultado.

## Compatibilidad y documentación

- Mantén el protocolo 8.60, datapack, `config.lua`, schemas SQL y API Lua compatibles con TFS 0.4.
- Documenta diferencias intencionales de comportamiento en la [matriz de compatibilidad](https://github.com/bitebait/otz/blob/main/scripts/compat/MATRIX.md) y actualiza `CHANGELOG.md` para cambios visibles para administradores.
- Mantén contraseñas, archivos `.env`, bases reales y recursos propietarios fuera de commits e issues.
- Colabora con guías, traducciones (EN, ES, PT-BR) y reportes en [GitHub Issues](https://github.com/bitebait/otz/issues). Reporta fallos de seguridad en privado en [Seguridad](/es/docs/security/).

Las contribuciones se distribuyen bajo [GPL-3.0-or-later](https://github.com/bitebait/otz/blob/main/LICENSE).
