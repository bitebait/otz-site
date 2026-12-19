---
title: "Documentación de OTZ"
description: "Instala OTZ, migra tu servidor TFS 0.4, revisa la compatibilidad y opera en producción."
lang: "es"
sidebar:
  label: "Resumen"
---

<!-- source: docs/README.md -->

Sigue esta ruta para pasar de una prueba local a un servidor 8.60 en producción:

1. [Instalación](/es/docs/install/): descarga OTZ, verifica el archivo y levanta una prueba local.
2. [Migración desde TFS 0.4](/es/docs/migration/): valida una copia de tu datapack, base de datos y AAC con `--check`.
3. [Actualizar OTZ](/es/docs/upgrading/): actualiza con seguridad entre versiones de OTZ con pasos de respaldo y reversión.
4. [Compatibilidad](/es/docs/compatibility/): consulta revisiones TFS 0.4 validadas, soporte para SQLite, MySQL y MariaDB, protecciones integradas y límites actuales (OTX2 y 0.3.7).
5. [Operación y Docker](/es/docs/operations/): despliega con Docker Compose o `systemd`, configura respaldos y monitorea `/metrics`.
6. [Referencia de config.lua](/es/docs/configuration/): las 318 claves, 20 alias legados, flags CLI y soporte de `/reload config`.
7. [Seguridad](/es/docs/security/): protege tu servidor y reporta vulnerabilidades en privado.
8. [Contribuir](/es/docs/contributing/): compila desde el código fuente, ejecuta pruebas y envía mejoras.
