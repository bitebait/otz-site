---
title: "Compatibilidad"
description: "Revisiones TFS 0.4 probadas, bases compatibles, correcciones heredadas, AAC y límites actuales."
lang: "es"
sidebar:
  label: "Compatibilidad"
---

<!-- source: docs/es/COMPATIBILITY.md -->

OTZ implementa el protocolo 8.60 y el comportamiento de TFS 0.4 usando `r3777` como referencia para datapacks, `config.lua`, schemas SQL y API Lua. Para cobertura línea por línea, consulta la [matriz técnica de compatibilidad](https://github.com/bitebait/otz/blob/main/scripts/compat/MATRIX.md).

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

## Correcciones heredadas de TFS 0.4

OTZ mantiene fiel la jugabilidad 8.60 y cierra fallos clásicos de seguridad, persistencia y estabilidad de TFS 0.4.

| Área | Qué fallaba en TFS 0.4 | Cómo lo resuelve OTZ |
|---|---|---|
| Inyección de código Lua | Textos en libros, reportes, opcodes, talkactions y NPCs podían ejecutarse como Lua. | Trata la entrada del jugador solo como texto, nunca código. |
| Inyección SQL y escape | Consultas concatenadas, escape roto en SQLite y comodines `LIKE` sin escapar. | Escrituras parametrizadas y escape seguro. |
| Paquetes y mapas malformados | Desbordamientos de búfer, caídas con paquetes truncados y recursión sin límite. | Valida longitudes y límites, cerrando sesiones malformadas. |
| Dupes de economía | Guardados separados en comercio, casas, banco, correo y guerras de gremio. | Transacción SQL atómica única con reversión ante error. |
| Pérdida de objetos en casas | Objetos movibles dentro de contenedores fijos retirados desaparecían al arrancar. | Rescata objetos al piso de la casa o Depot, o aísla la casa con seguridad. |
| Caídas en reload y bucles | Recargas rotas, divisiones por cero y bucles de teletransporte o NPC tiraban el servidor. | Conserva la config previa si falla el reload y corta bucles. |
| Baneos y privacidad de GM | Baneos en memoria y fugas de monstruos invisibles o GMs en Ghost Mode. | Revalida baneos guardados y bloquea fugas de visibilidad. |
| Admin y protección por IP | Admin/Manager abiertos a conexiones remotas; tabla de IPs sin límite. | Restringe Admin/Manager a `127.0.0.1` y acota tablas por IP. |
| Combate, Frags y botín | Día de frag corto (84600 s), Red Skull indebida y errores de vista por piso. | Usa días de 86400 s, reglas fieles de skull y control de visión por piso. |
| Comandos, logs y tildes | `/attr` invertido, `/reload mods` roto, carpetas de log ausentes y tildes rotas. | Corrige `/attr` y `/reload`, crea `logs/talkactions/` y convierte Latin-1. |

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
