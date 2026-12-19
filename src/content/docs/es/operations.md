---
title: "Operación y Docker"
description: "Ejecuta OTZ en VPS con Docker Compose o systemd, configura firewall, respaldos y monitoreo."
lang: "es"
sidebar:
  label: "Operación y Docker"
---

<!-- source: docs/es/OPERATIONS.md -->

Esta guía explica cómo operar OTZ en producción con Docker Compose o `systemd`. Los archivos de despliegue están en `deploy/` dentro del repositorio. Para pruebas locales, consulta [Instalación](/es/docs/install/).

## Perfil de producción

`deploy/config.production.lua` añade protecciones de producción sin cambiar tu mapa, base de datos ni IP pública. Docker Compose lo carga después de `config.lua`; en instalaciones nativas, copia las opciones que necesites al final de `config.lua`. La lista completa de claves, valores por defecto y flags CLI está en la [Referencia de config.lua](/es/docs/configuration/).

| Área | Opciones clave | Para qué sirve |
|---|---|---|
| Límites de red | `maxPacketsPerSecond`, `maxConnectionsPerIP`, `maxConnections`, `firstPacketTimeoutMs`, `readTimeoutMs`, `writeTimeoutMs`, `loginBlockSameProtocol` | Limita paquetes por sesión, conexiones por IP y plazos de conexión, bloquea la IP en todos los protocolos y limita los inicios de sesión simultáneos por IP. |
| Account Manager | `accountManager`, `accountManagerMaxAccountsPerIP`, `accountManagerWindowSeconds` | El perfil deja el Account Manager activo (`accountManager = true`, 5 cuentas nuevas por IP por hora). Usa `accountManager = false` cuando un AAC gestiona el registro. |
| Nombres y outfits | `reservedNamePatterns`, `forbiddenNames`, `deletePlayersWithMonsterName`, `enforceOutfitColorMax`, `inviteExhaustMs` | Bloquea nombres reservados y de monstruos, rechaza colores de outfit inválidos y limita invitaciones de grupo. |
| Límites por tile | `tileLimit`, `protectionTileLimit`, `houseTileLimit` | Limita pilas de objetos en casillas normales, zonas de protección y casas. |
| Contraseñas | `encryptionType = "bcrypt"`, `bcryptUpgradeOnLogin`, `bcryptLegacyType` | Guarda contraseñas nuevas con `bcrypt` y actualiza las antiguas al entrar. |
| Monitoreo | `metricsListen`, `enablePprof`, `slowScriptThresholdMs`, `slowTickThresholdMs` | Activa `/metrics` en loopback y registra scripts Lua o ticks lentos. |
| PROXY protocol | `proxyProtocol`, `proxyTrustedCIDRs` | Opcional; actívalo solo detrás de un proxy o filtro DDoS confiable. |

### Contraseñas

Antes de activar `bcrypt` en una base existente, confirma que tu AAC admite `bcrypt` y que `accounts.password` admite al menos 60 caracteres. Haz un respaldo antes. Si falta `server_config.encryption`, define `bcryptLegacyType` antes de activar `bcryptUpgradeOnLogin`.

### Límites de conexión y flood

- Sube `maxConnectionsPerIP` si varios jugadores comparten una IP pública (NAT o LAN).
- Las tablas de límite de conexión y de cuota del Account Manager se detienen en 65.536 IPs, para que un flood no crezca sin tope.
- Combina `proxyProtocol = true` con una lista explícita en `proxyTrustedCIDRs` detrás de un proxy, y usa el filtrado de red del proveedor contra floods volumétricos.

## Prueba local con Docker Compose

Copia `.env.example` a `.env` y define `OTZ_DB_PASSWORD`. En Linux y macOS, ejecuta `chmod 600 .env` antes de editarlo. Desde la raíz del repositorio, los mismos comandos valen en Linux, macOS y Windows:

```bash
docker compose -f docker-compose.local.yml up -d --build
docker compose -f docker-compose.local.yml logs --tail=100
docker compose -f docker-compose.local.yml stop
docker compose -f docker-compose.local.yml down
```

Conecta tu cliente 8.60 a `127.0.0.1:7171`. `logs` muestra el arranque, `stop` detiene conservando la base y `down` quita contenedores y redes. Si este `.env` también fija una etiqueta `OTZ_IMAGE` publicada, comenta esa línea antes de `up -d --build` para que la compilación local no vuelva a etiquetar la imagen publicada.

## Docker Compose (VPS)

Prueba la pila de Compose limitada a loopback (`127.0.0.1`) hasta cambiar la contraseña o eliminar el Account Manager inicial (`1`/`1`).

1. Copia `.env.example` a `.env` y define `OTZ_DB_PASSWORD`. En Linux y macOS, ejecuta `chmod 600 .env` antes de editarlo.
2. Define `OTZ_PUBLIC_IP` (`127.0.0.1` en la prueba inicial y luego la IP pública de tu VPS).
3. Copia `docker-compose.yml` a `docker-compose.loopback.yml`, antepone `127.0.0.1:` a ambos puertos de OTZ y prueba:

```bash
docker compose -f docker-compose.loopback.yml config --no-interpolate
docker compose -f docker-compose.loopback.yml up -d --build
docker compose -f docker-compose.loopback.yml ps
docker compose -f docker-compose.loopback.yml logs --tail=100
```

4. Si quieres ejecutar `--check` dentro del contenedor:

```bash
docker compose run --rm otz --check --config=/etc/otz/config.lua
```

5. Tras asegurar la cuenta `1`/`1` y configurar el firewall, pon la IP pública en `.env` y ejecuta `docker compose up -d` sobre el `docker-compose.yml` original.

Compose ejecuta OTZ sin root (`UID 65532`), monta `./data` y `./mods` en solo lectura, mantiene MariaDB en red interna (puerto `3306` nunca publicado) y espera hasta cinco minutos (`stop_grace_period: 5m`) para guardar al detener.

En lugar de compilar en la VPS con `--build`, puedes usar la imagen oficial en GitHub Container Registry fijada a una versión concreta (`ghcr.io/bitebait/otz:v0.2.0`; evita `:latest` en producción).

| Variable en `.env` | Para qué sirve |
|---|---|
| `OTZ_PUBLIC_IP` | IP pública anunciada a los clientes (obligatoria). |
| `OTZ_DB_PASSWORD` | Contraseña de la base (obligatoria; usa comillas simples si tiene símbolos). |
| `OTZ_LOGIN_PORT`, `OTZ_GAME_PORT` | Puertos de login y juego (por defecto `7171` y `7172`). |
| `OTZ_CONFIG_FILE` | Archivo de configuración base (por defecto `./config.lua.dist`). |
| `OTZ_IMAGE` | Etiqueta o digest opcional de la imagen publicada (`ghcr.io/bitebait/otz:v0.2.0`). Por defecto: compilar `otz:local`. |
| `OTZ_PRODUCTION_CONFIG` | Ruta opcional para perfil de producción propio. |
| `OTZ_GOMEMLIMIT`, `MARIADB_BUFFER_POOL`, `MARIADB_MAX_CONNECTIONS` | Límites de memoria y conexiones. |

### Memoria según el tamaño de la VPS

Valores iniciales para un datapack pequeño (deja margen para el sistema y el tamaño del mapa):

| RAM de VPS | `OTZ_GOMEMLIMIT` | `MARIADB_BUFFER_POOL` | `MARIADB_MAX_CONNECTIONS` |
|---|---|---|---|
| 2 GB | `768MiB` | `192M` | `40` |
| 4 GB | `2048MiB` | `384M` | `60` |
| 8 GB | `4096MiB` | `768M` | `100` |

Mide picos reales de RAM y pausas de memoria (GC) con tu mapa y carga real, y ajusta `OTZ_GOMEMLIMIT` en pasos pequeños si hace falta. El `.env` de ejemplo define `OTZ_GOMEMLIMIT=768MiB`. Comenta esa línea y deja `GOGC` y `GOMEMLIMIT` sin definir para que OTZ ajuste el GC una vez tras el arranque cuando la memoria viva supere 768 MiB (piso 60).

### Comandos diarios de Docker

| Tarea | Comando |
|---|---|
| Ver estado | `docker compose ps` |
| Ver registros | `docker compose logs --tail=100` |
| Detener guardando todo | `docker compose stop` |
| Actualizar (build local) | `docker compose up -d --build` después del respaldo. |
| Actualizar (imagen publicada) | Define `OTZ_IMAGE` y ejecuta `docker compose pull otz` y, en la línea siguiente, `docker compose up -d --no-build`. Consulta [Actualizar OTZ](/es/docs/upgrading/) después del respaldo. |

### Sitio de cuentas externo (AAC)

Conecta el contenedor del AAC a la red interna de Compose (`<proyecto>_backend`) con su propio usuario en `mariadb:3306`. Mantén `3306` cerrado a internet, sirve el AAC por HTTPS, pon `accountManager = false`, alinea `encryptionType`, monta `./data` en solo lectura y configura el intervalo de estado del sitio igual o superior a `statusTimeout` (por defecto `5000` ms).

## Linux sin Docker (`systemd`)

Ejecuta OTZ con un usuario dedicado sin privilegios (nunca como `root`):

1. Crea el usuario `otz` y la carpeta `/var/lib/otz` con `data/`, `mods/` y tu base SQLite (si la usas). Coloca la configuración en `/etc/otz/config.lua`.
2. Copia el binario a `/usr/local/bin/otz` y `deploy/otz.service` a `/etc/systemd/system/otz.service`.
3. Valida como usuario `otz`: `otz --check --config=/etc/otz/config.lua`.
4. Recarga e inicia: `sudo systemctl daemon-reload && sudo systemctl enable --now otz`.

El servicio fija `LimitNOFILE=65535` y `TimeoutStopSec=300s` para guardar con seguridad. Nunca detengas OTZ con `kill -9`.

## Red y firewall

- Abre a internet solo TCP `7171` (login), TCP `7172` (juego) y SSH con clave.
- Nunca expongas `3306` (base de datos) ni `9090` (métricas).
- Nunca dejes `TFS_FORCE_LOOPBACK=1` activo en producción.

## Copias de seguridad

`deploy/backup-safe.sh` genera respaldos en línea consistentes para SQLite (`sqlite3`) o MariaDB InnoDB (`mariadb-dump` usando un archivo `.cnf` para no exponer contraseñas en la línea de comandos):

```bash
deploy/backup-safe.sh sqlite  /var/lib/otz/theforgottenserver.s3db /backups/otz-$(date +%F).s3db
deploy/backup-safe.sh mariadb /etc/otz/backup.cnf forgottenserver  /backups/otz-$(date +%F).sql
```

`deploy/backup-safe.sh` es para hosts Linux y macOS con Bash. En Docker Compose (Linux, macOS y Windows), ejecuta `docker compose stop otz` para dejar MariaDB en marcha y vuelca con un comando por línea. Para copiar el volumen sin conexión, ejecuta `docker compose stop` en lugar de estos comandos:

```bash
docker compose exec mariadb mariadb-dump --single-transaction --routines --triggers --result-file=/tmp/otz.sql -u otz -p forgottenserver
docker compose cp mariadb:/tmp/otz.sql ./otz.sql
docker compose exec mariadb rm -f /tmp/otz.sql
```

En Linux y macOS, restringe permisos con `chmod 600 ./otz.sql`.

Para MySQL, mantén `mysqldump`. Programa respaldos diarios (cron o temporizador systemd), guarda copias fuera de la VPS, incluye `config.lua`, `data/` y `mods/`, y prueba restauraciones periódicamente.

## Monitoreo

Define `metricsListen = "127.0.0.1:9090"` para diagnósticos solo en loopback:

- `GET /healthz`: comprobación simple de estado.
- `GET /metrics`: métricas Prometheus de guardados del mundo (`tfs_world_save_total`, duración por fase), memoria y pausas de memoria (GC) de Go (`tfs_go_memory_managed_bytes`, `tfs_go_gc_heap_live_bytes`, `tfs_go_gc_pause_seconds`), latencia del planificador y duración de tareas (`tfs_dispatch_task_duration_seconds`).
- `deploy/grafana-dashboard.json`: panel Grafana listo para importar.
- `slowScriptThresholdMs` y `slowTickThresholdMs`: registran scripts Lua y ticks lentos en milisegundos.

En una instalación nativa, lee las métricas remotas por túnel SSH (`ssh -L 9090:127.0.0.1:9090 usuario@vps`) en vez de abrir el puerto `9090`. En Docker Compose ese puerto queda en el loopback del contenedor y no se publica, así que el recolector tiene que compartir la red del contenedor de OTZ. Mantén `enablePprof = false` salvo en investigaciones puntuales.

## Apagado limpio

`SIGTERM` y `Ctrl+C` terminan tareas pendientes y guardan jugadores, casas y mundo antes de salir (`0` si tuvo éxito, `1` si falló el guardado). Espera a que termine el proceso y revisa el registro antes de copiar archivos de base de datos.

Reporta vulnerabilidades en privado en [Seguridad](/es/docs/security/).
