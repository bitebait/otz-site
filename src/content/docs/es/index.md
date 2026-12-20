---
title: "Documentación de OTZ"
description: "Instala, migra, configura y opera un servidor OpenTibia 8.60 en OTZ con datapacks antiguos TFS 0.4 (r3749 a r3973 + opt-ins)."
lang: "es"
sidebar:
  label: "Resumen"
---

<!-- source: docs/README.md -->

OTZ es la solución moderna definitiva para servidores 8.60, compatible con datapacks antiguos (TFS 0.4, revs r3749 a r3973 y opt-ins). Tu datapack queda intacto para probar en una copia y volver atrás cuando quieras. Sigue esta ruta para pasar de una prueba local a un servidor en vivo:

1. [Instalación](/es/docs/install/): descarga OTZ, verifica el archivo y levanta una prueba local.
2. [Migración desde TFS 0.4](/es/docs/migration/): valida una copia de tu datapack, base de datos y AAC con `--check`.
3. [Actualizar OTZ](/es/docs/upgrading/): actualiza con seguridad entre versiones de OTZ con pasos de respaldo y reversión.
4. [Compatibilidad](/es/docs/compatibility/): consulta revisiones TFS 0.4 validadas, soporte para SQLite, MySQL y MariaDB, protecciones integradas y límites actuales (OTX2 y 0.3.7).
5. [Operación y Docker](/es/docs/operations/): despliega con Docker Compose o `systemd`, configura respaldos y monitorea `/metrics`.
6. [Referencia de config.lua](/es/docs/configuration/): las 318 claves, 20 alias legados, flags CLI y soporte de `/reload config`.
7. [Seguridad](/es/docs/security/): protege tu servidor y reporta vulnerabilidades en privado.
8. [Contribuir](/es/docs/contributing/): compila desde el código fuente, ejecuta pruebas y envía mejoras.
