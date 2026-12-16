---
title: "Actualizar OTZ"
description: "Cómo actualizar OTZ con seguridad entre versiones, respaldar el servidor, pasar de v0.1.0 a v0.2.0 y volver atrás si hace falta."
lang: "es"
sidebar:
  label: "Actualizar OTZ"
---

<!-- source: docs/es/UPGRADING.md -->

Usa esta guía cada vez que actualices tu servidor OTZ a una nueva versión. Reúne el procedimiento estándar de respaldo y validación, las notas por versión empezando por el paso de `v0.1.0` a `v0.2.0`, y cómo volver a la versión anterior con seguridad si lo necesitas.

## Paso a paso estándar

Sigue este orden en cada actualización de OTZ (ejecutable nativo o Docker Compose):

1. **Revisa las notas de la versión.** Lee el [Changelog](/es/changelog/) y la sección correspondiente más abajo antes de cambiar un servidor activo.
2. **Detén el servidor de forma limpia.** Envía `SIGTERM` o pulsa `Ctrl+C`. En Docker Compose, ejecuta `docker compose stop otz` para dejar MariaDB en marcha y volcar el SQL, o `docker compose stop` si vas a copiar el volumen sin conexión. No ejecutes `docker compose down`. Espera a que termine el guardado del mundo y se cierre el proceso. Nunca detengas OTZ con `kill -9`.
3. **Haz una copia de seguridad completa.**
   - **SQLite:** copia tu archivo `.s3db` solo después de detener OTZ y cerrar cualquier archivo `-wal` pendiente, o ejecuta `deploy/backup-safe.sh sqlite <origen.s3db> <backup.s3db>`.
   - **MySQL:** ejecuta `mysqldump --single-transaction --routines --triggers <base> > backup.sql` (con archivo `.cnf` para no exponer contraseñas en la línea de comandos).
   - **MariaDB (InnoDB):** ejecuta `deploy/backup-safe.sh mariadb <cliente.cnf> <base> <backup.sql>` (o `mysqldump --single-transaction --routines --triggers <base> > backup.sql` con archivo `.cnf`).
   - **Docker Compose (Linux, macOS y Windows):** `deploy/backup-safe.sh` es para hosts Linux y macOS con Bash. Con MariaDB en marcha (`docker compose stop otz`), vuelca con un comando por línea. Para copiar el volumen sin conexión, usa `docker compose stop`. Para MySQL, usa `mysqldump` como arriba.

     ```bash
     docker compose exec mariadb mariadb-dump --single-transaction --routines --triggers --result-file=/tmp/otz.sql -u otz -p forgottenserver
     docker compose cp mariadb:/tmp/otz.sql ./otz.sql
     docker compose exec mariadb rm -f /tmp/otz.sql
     ```

     En Linux y macOS, restringe permisos con `chmod 600 ./otz.sql`.
   - Guarda también una copia del ejecutable anterior y de tu `config.lua`.
4. **Cambia el ejecutable o la etiqueta Docker.** Descarga el paquete de la nueva versión, verifica `SHA256SUMS.txt` y sustituye el binario. En Docker Compose, fija `OTZ_IMAGE` en `.env` con la etiqueta exacta (por ejemplo `ghcr.io/bitebait/otz:v0.2.0`) en lugar de `:latest` y ejecuta `docker compose pull otz`, o recompila en local.
5. **Valida con `--check`.** Ejecuta una comprobación de solo lectura antes de reabrir al público:

```bash
# Linux / macOS
./otz --check --config config.lua

# Windows PowerShell
.\otz.exe --check --config config.lua

# Docker Compose
docker compose run --rm otz --check --config=/etc/otz/config.lua
```

Corrige cualquier error y revisa los avisos antes de iniciar el servidor.

6. **Inicia y comprueba el funcionamiento.** Arranca OTZ (con imagen publicada en Docker Compose, ejecuta `docker compose pull otz` y, en la línea siguiente, `docker compose up -d --no-build`) y verifica acceso, objetos, depot, casas, guardados, tu sitio AAC (si lo usas) y los logs de arranque.
7. **Vuelve atrás si hace falta (rollback).** Detén OTZ de forma limpia y restaura el ejecutable anterior. Si la versión nueva escribió datos en la base incompatibles con la anterior, restaura también el respaldo del paso 3. Restaurar un respaldo previo descarta el progreso guardado después de ese momento.

<a id="v0-1-0-a-v0-2-0"></a>
## Pasar de v0.1.0 a v0.2.0

La actualización es directa y no requiere recrear la base de datos. Además corrige los cuatro puntos abiertos de la `v0.1.0`: el log de `bcrypt` al arrancar, el cierre limpio con `managerPort = 0`, el foco de NPC durante guardados de desconexión pendientes y el `statusTimeout` por defecto para listas de servidores.

| Elemento | Qué cambió en `v0.2.0` | Acción recomendada |
|---|---|---|
| `statusTimeout` | Pasa a `5000` ms (`5 s`) por IP por defecto para que las listas de servidores que consultan cada minuto no marquen servidores activos como caídos. Los valores explícitos en `config.lua` siguen mandando. | No requiere cambios salvo que prefieras otro intervalo. Alinea la caché de estado de tu AAC si defines un valor propio. |
| Claves de texto en storage Lua | El almacenamiento de criaturas y global admite claves de texto junto a las numéricas. En MySQL y MariaDB usa las tablas auxiliares InnoDB `otz_player_storage_text` y `otz_global_storage_text`, y exige InnoDB en `player_storage` y `global_storage`. MyISAM sigue funcionando solo con claves numéricas. | Convierte `player_storage` y `global_storage` a InnoDB antes de usar claves de texto. Detén todas las instancias de OTZ antes de editar esas tablas auxiliares directamente por SQL. |
| Docker Compose y GC automático | El ajuste automático de GC actúa una vez tras el arranque cuando la memoria activa supera `768 MiB`, solo si `GOGC`, `GOMEMLIMIT` y `OTZ_GOMEMLIMIT` no están definidos. Docker Compose ya no aplica un tope fijo de `768 MiB` si omites `OTZ_GOMEMLIMIT`. | Comenta `OTZ_GOMEMLIMIT=768MiB` en `.env` si quieres usar el ajuste automático de GC, o deja un valor acorde a tu mapa y RAM. |
| `runFile`, `outputLog` y logs | `"0"`, `"false"` y `"no"` (o `--runfile=0` y `--log=0`) desactivan `runFile` y `outputLog` sin crear archivos. La consola usa `HH:MM:SS`, los archivos de log usan `DD/MM/YYYY HH:MM:SS`, el arranque listo muestra `>> All systems ready, starting server...` y el cierre empieza con `Preparing to shut down the server...` y termina en `... done.` o `... failed.`. | Actualiza scripts de monitoreo que busquen el texto antiguo. Si alguna instalación escribía en un archivo llamado literalmente `false`, pásale una ruta explícita. |
| Opciones nuevas e imágenes GHCR | `antiPushDelay` (en milisegundos, recargable) viene desactivada por defecto. Las imágenes multiarquitectura oficiales se publican en `ghcr.io/bitebait/otz:v0.2.0`. | Activa `antiPushDelay` en `config.lua` solo si la necesitas. Fija `OTZ_IMAGE=ghcr.io/bitebait/otz:v0.2.0` en `.env` si prefieres usar la imagen publicada en vez de compilar en local. |

### Rollback de v0.2.0 a v0.1.0

- **Cambio directo de ejecutable:** si ningún script guardó claves de texto en storage (`otz_player_storage_text`, `otz_global_storage_text`) ni se convirtieron cuentas a `bcrypt` en un entorno cuyo AAC no lo admite, detén `v0.2.0` de forma limpia y vuelve a iniciar `v0.1.0` sin restaurar la base de datos.
- **Restauración de base necesaria:** si ya se guardaron claves de texto, o si se convirtieron cuentas a `bcrypt` y tu AAC no admite hashes `bcrypt`, restaura el respaldo de la base tomado antes de actualizar (se descarta el progreso posterior a ese respaldo).
- **Revisión de configuración:** quita o comenta cualquier clave exclusiva de `v0.2.0` que hayas añadido (como `antiPushDelay`) y ejecuta `./otz --check --config config.lua` con el ejecutable `v0.1.0` antes de reabrir.

## Versiones futuras

Cada nueva versión de OTZ (`v0.3.0`, `v1.0.0` y lanzamientos posteriores) tendrá aquí su propia sección dedicada con cambios de esquema, valores por defecto de `config.lua`, ajustes de Docker y notas de rollback, siempre sincronizada con el [Changelog](/es/changelog/). Antes de actualizar un servidor en producción, prueba primero la nueva versión en una copia de tu datapack y base de datos con `--check`.

Para consultar todas las claves, copias de seguridad en producción o la migración inicial desde TFS 0.4, visita [Referencia de config.lua](/es/docs/configuration/), [Operación y Docker](/es/docs/operations/) y [Migración desde TFS 0.4](/es/docs/migration/).
