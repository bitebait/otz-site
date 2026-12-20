---
title: "Compatibilidad"
description: "Revisiones antiguas TFS 0.4 validadas (r3749 a r3973), funciones opt-in en config.lua, soporte para SQLite, MySQL y MariaDB, sitios AAC y protecciones integradas."
lang: "es"
sidebar:
  label: "Compatibilidad"
---

<!-- source: docs/es/COMPATIBILITY.md -->

OTZ es la solución moderna definitiva para servidores 8.60, compatible con datapacks antiguos (TFS 0.4, revs r3749 a r3973 y opt-ins). Tus archivos quedan intactos para validar una copia con `--check` y volver atrás cuando quieras; r3777 es la referencia para datapacks, config.lua, esquemas SQL y la API Lua (1.499/1.500 elementos en la matriz y 399 APIs Lua).

## Datapacks TFS 0.4

OTZ soporta SQLite, MySQL (modo estricto) y MariaDB para servidores TFS 0.4 (8.60). La tabla siguiente registra las combinaciones ya validadas en pruebas automáticas de extremo a extremo (arranque, acceso, movimiento, combate, NPCs y persistencia tras reinicio):

| Revisión | SQLite | MySQL | MariaDB | Notas |
|---|---|---|---|---|
| `r3777` | Probado | - | Probado | Referencia de API y comportamiento. |
| `r3884` | Probado | Probado | Probado | Compatible con `items.xml` y parámetros opcionales Lua de `r3884`. |
| `r3973` | Probado | - | - | Datapack 8.60 original validado. |
| `r3749` | Probado* | - | - | Quita la coma final sobrante en `data/lib/000-constant.lua` en una copia. |

Las celdas con `-` aún no tienen una prueba dedicada de extremo a extremo; el soporte general de la base sigue activo.

Ejecuta `./otz --check` antes de iniciar. Señala errores de Lua y del datapack con archivo y línea. Los binarios para macOS (Apple Silicon e Intel) aún esperan más pruebas completas de la comunidad.

### Notas para scripts Lua de `r3884`

- `getPlayerSkillLevel(cid, skill)` devuelve la skill base por defecto (pasa `false` como tercer argumento para la skill efectiva). En `getCreatureMaxHealth`, `getCreatureMaxMana` y `getPlayerSoul`, pasa `true` como segundo argumento para el valor base.
- `getTownTemplePosition` lee el ID de ciudad en el primer argumento.
- `dodirectory` carga archivos Lua desde `dataDirectory` (pasa `true` como segundo argumento para subcarpetas; los enlaces simbólicos dentro del datapack se rechazan).

## Estabilidad y protecciones integradas

OTZ mantiene fiel la jugabilidad 8.60 con foco en seguridad, persistencia atómica y estabilidad en ejecución.

| Área | Cómo lo gestiona OTZ |
|---|---|
| Aislamiento de entrada Lua | Trata la entrada del jugador en libros, reportes, opcodes, talkactions y NPCs solo como texto, nunca como código. |
| Consultas SQL y escape | Usa escrituras parametrizadas y escape seguro, incluido SQLite y comodines LIKE. |
| Validación de paquetes y mapas | Aplica controles estrictos de longitud, cálculos y profundidad de contenedores, cerrando sesiones malformadas. |
| Guardados económicos atómicos | Graba comercios, casas, banco, correo y guerras de gremio en una única transacción SQL con reversión ante error. |
| Resguardo de objetos en casas | Rescata objetos movibles de contenedores fijos retirados al piso de la casa o al Depot, o aísla la casa con seguridad. |
| Recargas y bucles seguros | Conserva la configuración previa si falla una recarga y corta bucles de teletransporte o NPC con seguridad. |
| Baneos y visibilidad | Revalida baneos guardados en la base de datos y aplica controles de visibilidad para criaturas invisibles y Ghost Mode. |
| Admin y límites por IP | Restringe Admin y Manager a 127.0.0.1 por defecto y acota las tablas de seguimiento por IP. |
| Combate, frags y visión | Aplica días de frag de 86400 s, reglas consistentes de skull y control de visión por piso. |
| Comandos, logs y codificación | Valida /attr y /reload mods, crea logs/talkactions/ automáticamente y convierte acentos Latin-1 con seguridad. |

<a id="otx2-y-tfs-037"></a>

## Límites actuales: OTX2 y TFS 0.3.7

- **TFS 0.3.7:** [funciones opcionales](/es/docs/migration/#funciones-nativas-y-opcionales) seleccionadas (Cast, monstruos en campos) cuentan con pruebas automatizadas; la validación de un datapack 0.3.7 completo sigue pendiente.
- **OTX2:** hay claves opcionales seleccionadas en `config.lua`; la compatibilidad completa con datapacks OTX2 aún no está validada.

## Sitios de cuentas (AAC)

Consulta [Sitios de cuentas (AAC)](/es/docs/migration/#sitios-de-cuentas-aac) para ver configuraciones validadas con MyAAC + Gesior Shop System, Gesior2012 y Znote AAC (`TFS_03`).

## Codificación de texto

Los clientes 8.60 oficiales usan ISO-8859-1 (Latin-1), que cubre acentos de español, portugués, francés y alemán. Las compilaciones UTF-8 de OTClient muestran además polaco, ruso e idiomas asiáticos.

- `clientEncoding = "latin1"` (por defecto en configs nuevas): convierte texto UTF-8 y nombres con tilde a Latin-1 conservando bytes Latin-1 previos.
- `clientEncoding = "raw"` (por defecto si se omite en configs existentes): conserva los bytes originales para datapacks legados u OTClient UTF-8.

Prueba siempre los cambios de codificación en una copia siguiendo [Migración desde TFS 0.4](/es/docs/migration/).
