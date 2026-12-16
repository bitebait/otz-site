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

## Ajustes de la base de datos

- **SQLite:** define `sqlType = "sqlite"` y apunta `sqlFile` a la base copiada (la carpeta necesita permisos de escritura). Usa `./otz --init-sqlite` solo para empezar desde cero.
- **MySQL / MariaDB:** define `sqlType = "mysql"` con `sqlHost`, `sqlPort`, `sqlDatabase`, `sqlUser` y `sqlPass`. Mantén el modo SQL estricto activo y `max_allowed_packet` en 16 MiB o más cuando el guardado de casas esté activo.

En Linux, `sqlHost = "localhost"` usa socket Unix; usa `127.0.0.1` para TCP o el nombre del servicio (`mariadb`) en Docker Compose. En Windows, `localhost` usa TCP en `127.0.0.1`.

### Claves de texto en almacenamiento Lua

El almacenamiento de criaturas y global acepta claves de texto (hasta 32 caracteres UTF-8) junto a claves numéricas. Las columnas enteras existentes conservan las claves numéricas en su lugar y guardan las de texto en tablas auxiliares InnoDB (`otz_player_storage_text`, `otz_global_storage_text`). Las tablas base (`player_storage`, `global_storage`) también deben usar InnoDB para claves de texto. Detén todas las instancias de OTZ antes de editar las tablas auxiliares directamente.

## Contraseñas

Conserva tu `encryptionType` actual durante la prueba de migración. Confirma que tu AAC usa el mismo algoritmo y formato de salt antes de reabrir registros. Para pasar a `bcrypt` con actualización automática al iniciar sesión, consulta [Operación y Docker](/es/docs/operations/).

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
