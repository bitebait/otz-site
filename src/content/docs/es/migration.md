---
title: "Migración desde TFS 0.4"
description: "Valida una copia del datapack, base de datos y sitio AAC de tu servidor TFS 0.4 con OTZ."
lang: "es"
sidebar:
  label: "Migración desde TFS 0.4"
---

<!-- source: docs/es/MIGRATION.md -->

OTZ sigue el modelo TFS 0.4 (`r3777` como referencia, con cuatro revisiones probadas en [Compatibilidad](/es/docs/compatibility/#datapacks-tfs-04)). Prueba siempre en una **copia** de tu datapack y base de datos antes de migrar un servidor activo. Si vienes de OTX2, revisa la [compatibilidad actual con OTX2 y TFS 0.3.7](/es/docs/compatibility/#otx2-y-tfs-037) primero.

## Preparar y validar una copia

1. **Respaldo y copia.** Detén el servidor y pausa las escrituras del sitio AAC. Copia la base de datos, `config.lua`, `data/` y `mods/` en una carpeta separada de pruebas. En SQLite, completa cualquier checkpoint WAL pendiente antes de copiar.
2. **Estructura intacta.** Mantén el mapa `.otbm` junto con los archivos de casas y spawns. Crea una carpeta `mods/` vacía si no usas mods.
3. **Ejecutar `--check` (solo lectura).** Apunta `sqlType` y las credenciales de `config.lua` a la copia y ejecuta:

```bash
./otz --check --config config.lua
```

En Windows PowerShell, ejecuta `.\otz.exe --check --config config.lua`. Corrige los errores y revisa los avisos (incluidas tablas SQL adicionales de scripts o plugins AAC). El código `0` indica sin errores; `1` indica errores encontrados.

En Linux, los nombres de archivo distinguen mayúsculas y minúsculas. Al migrar desde Windows, ejecuta `./otz --check --fix-case` en una terminal interactiva para revisar y confirmar cada renombrado uno a uno. Verifica primero los nombres de carpetas y evita enlaces simbólicos en `dataDirectory`.

4. **Iniciar y probar.** Ejecuta `./otz --config config.lua` en la copia. Prueba acceso, creación de personaje, combate, guardado, apagado limpio, reinicio, inventario, Depot, casas, gremios y flujos del AAC.

> **Importa `schemas/mysql.sql` o `schemas/sqlite.sql` solo en una base nueva y vacía.** Nunca los reapliques sobre una base que ya tiene jugadores.

## Migrar un servidor TFS 0.4 en 5 pasos

Elige la lista de tu sistema operativo. Ejecuta siempre toda la secuencia en una copia de pruebas antes de migrar un servidor activo.

### Linux

1. **Respaldar y preparar una copia de pruebas.** Detén el servidor actual y pausa las escrituras del AAC (completa cualquier checkpoint WAL pendiente en SQLite). Copia la base de datos, `config.lua`, `data/` (manteniendo el mapa `.otbm` con sus archivos de casas y spawns) y `mods/` (crea una carpeta `mods/` vacía si no usas mods) en una carpeta aparte, y descomprime allí el paquete Linux verificado (`linux-amd64` o `linux-arm64`, comprobado con `sha256sum -c SHA256SUMS.txt --ignore-missing`).
2. **Apuntar `config.lua` a la base de pruebas.** Conserva tu `encryptionType` actual y actualiza `sqlType` (`"sqlite"` o `"mysql"`) y las credenciales para la copia. Usa `sqlHost = "127.0.0.1"` para TCP (en Linux, `"localhost"` conecta por socket Unix).
3. **Ajustar mayúsculas y minúsculas al migrar desde Windows.** Los sistemas de archivos Linux distinguen mayúsculas de minúsculas. Ejecuta `./otz --check --fix-case --config config.lua` en una terminal interactiva para revisar y confirmar cada renombrado uno a uno (verifica primero los nombres de carpetas y evita enlaces simbólicos dentro de `dataDirectory`).
4. **Validar en modo solo lectura (`--check`).** Ejecuta:

```bash
./otz --check --config config.lua
```

Resuelve los errores indicados y revisa los avisos hasta obtener código de salida `0`.

5. **Iniciar en loopback y probar.** Arranca la copia vinculada a loopback:

```bash
TFS_FORCE_LOOPBACK=1 ./otz --config config.lua
```

Conecta tu cliente 8.60 a `127.0.0.1:7171` y prueba acceso, creación de personaje, combate, guardado, apagado limpio, reinicio, inventario, Depot, casas, gremios y flujos del AAC antes de pasar a producción.

### Windows

1. **Respaldar y preparar una copia de pruebas.** Detén el servidor actual y pausa las escrituras del AAC (completa cualquier checkpoint WAL pendiente en SQLite). Copia la base de datos, `config.lua`, `data/` (manteniendo el mapa `.otbm` con sus archivos de casas y spawns) y `mods/` (crea una carpeta `mods/` vacía si no usas mods) en una carpeta aparte, y descomprime allí `windows-amd64.zip` (verificado con `Get-FileHash` frente a `SHA256SUMS.txt`).
2. **Apuntar `config.lua` a la base de pruebas.** Conserva tu `encryptionType` actual y configura `sqlType` (`"sqlite"` con `sqlFile`, o `"mysql"` con `sqlHost = "127.0.0.1"`, `sqlPort`, `sqlDatabase`, `sqlUser` y `sqlPass`). En Windows, `localhost` también usa TCP en `127.0.0.1`.
3. **Validar en modo solo lectura (`--check`).** Abre PowerShell en la carpeta de pruebas y ejecuta:

```powershell
.\otz.exe --check --config config.lua
```

Resuelve los errores indicados y revisa los avisos hasta obtener código de salida `0`.

4. **Iniciar en loopback en PowerShell.** Mantén cerrado el acceso externo mientras validas la copia:

```powershell
$env:TFS_FORCE_LOOPBACK = '1'
.\otz.exe --config config.lua
```

Ejecutar `otz.exe` con doble clic requiere tener los puertos TCP `7171` y `7172` cerrados en el firewall.

5. **Comprobar juego, guardado y AAC.** Conecta tu cliente 8.60 a `127.0.0.1:7171` y prueba acceso, creación de personaje, combate, guardado, apagado limpio, reinicio, inventario, Depot, casas, gremios y flujos del AAC antes de abrir al público.

### macOS / Docker

1. **Respaldar y colocar tu copia del datapack.** Detén el servidor actual y pausa las escrituras del AAC. En macOS nativo, copia la base de datos, `config.lua`, `data/` (con el mapa `.otbm`, casas y spawns) y `mods/` en una carpeta de pruebas junto al binario `macos-amd64` o `macos-arm64` extraído (verificado con `shasum -a 256` frente a `SHA256SUMS.txt`). En Docker Compose (funciona igual en macOS, Linux y Windows), copia `data/` y `mods/` en un clon de pruebas del repositorio de OTZ.
2. **Configurar `.env` (Docker) o `config.lua` (macOS nativo).** En Docker Compose, copia `.env.example` a `.env` y define `OTZ_DB_PASSWORD` (en macOS y Linux, ejecuta `chmod 600 .env` antes de editarlo); revisa `mapName` y `encryptionType` en tu configuración de pruebas, o usa `OTZ_CONFIG_FILE` con `docker-compose.loopback.yml` como explica [Operación y Docker](/es/docs/operations/#docker-compose-vps). En macOS nativo, apunta `config.lua` a la base de pruebas usando `sqlHost = "127.0.0.1"` para TCP.
3. **Levantar la pila local en loopback.** En Docker Compose, ejecuta un comando por línea desde la raíz del repositorio (si `.env` fija una etiqueta `OTZ_IMAGE` publicada, coméntala antes de `--build`, o descarga con `docker compose -f docker-compose.local.yml pull otz` e inicia con `--no-build`):

```bash
docker compose -f docker-compose.local.yml up -d --build
docker compose -f docker-compose.local.yml logs --tail=100
```

Si migras un volcado SQL existente a Docker, impórtalo en el servicio `mariadb` en lugar de reaplicar `schemas/mysql.sql` sobre datos de jugadores. En macOS nativo, pasa primero al paso 4 para ejecutar `--check` antes de iniciar.

4. **Ejecutar la verificación en solo lectura (`--check`).** Valida configuración, mapa, ítems, scripts Lua y tablas SQL:

```bash
docker compose -f docker-compose.local.yml run --rm otz --check --config=/etc/otz/config.lua
```

En macOS nativo, ejecuta `./otz --check --config config.lua`. Resuelve los errores indicados y revisa los avisos hasta obtener código `0`.

5. **Probar el juego, el AAC y el apagado limpio.** En macOS nativo, inicia en loopback con `TFS_FORCE_LOOPBACK=1 ./otz --config config.lua`. Conecta tu cliente 8.60 a `127.0.0.1:7171` para comprobar acceso, combate, guardado, inventario, Depot, casas, gremios y flujos del AAC. En Docker Compose, detén de forma limpia conservando la base con:

```bash
docker compose -f docker-compose.local.yml stop
```

## Ajustes de la base de datos

- **SQLite:** define `sqlType = "sqlite"` y apunta `sqlFile` a la base copiada (la carpeta necesita permisos de escritura). Usa `./otz --init-sqlite` solo para empezar desde cero.
- **MySQL / MariaDB:** define `sqlType = "mysql"` con `sqlHost`, `sqlPort`, `sqlDatabase`, `sqlUser` y `sqlPass`. Mantén el modo SQL estricto activo y `max_allowed_packet` en 16 MiB o más cuando el guardado de casas esté activo.

En Linux, `sqlHost = "localhost"` usa socket Unix; usa `127.0.0.1` para TCP o el nombre del servicio (`mariadb`) en Docker Compose. En Windows, `localhost` usa TCP en `127.0.0.1`.

### Claves de texto en almacenamiento Lua

El almacenamiento de criaturas y global acepta claves de texto (hasta 32 caracteres UTF-8) junto a claves numéricas. Las columnas enteras existentes conservan las claves numéricas en su lugar y guardan las de texto en tablas auxiliares InnoDB (`otz_player_storage_text`, `otz_global_storage_text`). Las tablas base (`player_storage`, `global_storage`) también deben usar InnoDB para claves de texto. Detén todas las instancias de OTZ antes de editar las tablas auxiliares directamente.

## Contraseñas

Conserva tu `encryptionType` actual durante la prueba de migración. Confirma que tu AAC usa el mismo algoritmo y formato de salt antes de reabrir registros. Para pasar a `bcrypt` con actualización automática al iniciar sesión, consulta [Operación y Docker](/es/docs/operations/#contraseñas).

## Funciones nativas y opcionales

Las funciones base de TFS 0.4 y Cast vienen activas por defecto. Las opciones de TFS 0.3.7, OTX2 y controles extra de OTZ quedan apagados hasta añadirlos en `config.lua`. Si omites `encryptionType`, el valor por defecto del motor es `"sha1"` (`config.lua.dist` trae `"plain"` para pruebas locales; el perfil de producción usa `"bcrypt"`). Consulta la [Referencia de config.lua](/es/docs/configuration/) para cada clave y valor por defecto, y ejecuta `./otz --check` después de editar.

## Codificación de texto del cliente

Las configs nuevas a partir de `config.lua.dist` usan `clientEncoding = "latin1"`. Un `config.lua` que omite la clave mantiene `"raw"`. Consulta [Codificación de texto](/es/docs/compatibility/#codificación-de-texto).

## Sitios de cuentas (AAC)

Probado en MySQL y MariaDB (modo estricto). Valida páginas PHP y formularios en tu entorno de pruebas.

| AAC | Estado | Notas |
|---|---|---|
| MyAAC + Gesior Shop | Probado | Registro, acceso, tienda, clasificaciones y bloqueos validados de extremo a extremo. |
| Gesior2012 (`r3703+`) | Probado | Acceso validado; requiere `accounts.email_new_time` entero y PHP `bcmath`. |
| Znote AAC (`TFS_03`) | Probado | Registro, acceso, clasificaciones y bloqueos comprobados; ajusta los IDs de ciudad al mapa. |

Para notas detalladas por revisión, consulta la [matriz técnica de compatibilidad](https://github.com/bitebait/otz/blob/main/scripts/compat/MATRIX.md).

## Actualizar desde una versión anterior

¿Ya ejecutas OTZ y quieres pasar a una nueva versión (como `v0.1.0` a `v0.2.0`)? Sigue la guía dedicada [Actualizar OTZ](/es/docs/upgrading/) con pasos de respaldo, notas por versión y reversión segura.

## Solución de problemas

| # | Síntoma | Causa | Solución |
|---|---|---|---|
| 1 | Falla la base con `sqlHost = "localhost"` | En Linux usa socket Unix; en Docker apunta al propio contenedor. | Usa `127.0.0.1` para TCP o `mariadb` en Docker Compose. |
| 2 | Falla registro o acceso en AAC (`1054 / 42S22`) | Diferencia de schema o algoritmo de contraseña. | Revisa columnas en una copia y alinea `encryptionType` con el AAC. |
| 3 | `--check` indica que falta `mods/` | La carpeta `mods/` no existe. | Crea una carpeta `mods/` vacía o copia la tuya. |
| 4 | `Unable to load items (OTB)!` | Falta `items.otb` o no coincide con `items.xml`. | Copia ambos archivos juntos en `<dataDirectory>items/`. |
| 5 | Mapa no encontrado | Falta `.otbm` en `world/` o `mapName` es incorrecto. | Coloca mapa, casas y spawns en `world/` y verifica `mapName`. |
| 6 | Clientes externos no conectan | Sigue activo `TFS_FORCE_LOOPBACK=1` o puertos bloqueados. | Quita `TFS_FORCE_LOOPBACK`, pon la `ip` pública y abre TCP `7171`/`7172`. |
| 7 | Error de `proxyTrustedCIDRs` al iniciar | `proxyProtocol = true` sin lista de proxies confiables. | Añade los CIDR del proxy o desactiva `proxyProtocol`. |
| 8 | Casa aislada en cuarentena al arrancar | Falta casilla u objeto tras editar el mapa o el OTB. | Revisa el ID de la casa en el log, corrige en una copia y reinicia. |
