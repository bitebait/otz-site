---
title: "Instalación"
description: "Descarga, verifica e inicia OTZ en Windows, Linux, macOS o Docker."
lang: "es"
sidebar:
  label: "Instalación"
---

<!-- source: docs/es/INSTALL.md -->

Usa tu propio cliente 8.60 para el primer acceso.

## Descargar OTZ

Descarga el paquete para tu sistema en [GitHub Releases](https://github.com/bitebait/otz/releases/latest) y extráelo en una carpeta con permisos de escritura. Incluye el ejecutable, `config.lua.dist`, un datapack mínimo de prueba, `mods/` y los schemas SQL.

| Sistema | Sufijo del paquete |
|---|---|
| Windows x86-64 | `windows-amd64.zip` |
| Linux x86-64 / ARM64 | `linux-amd64.tar.gz`, `linux-arm64.tar.gz` |
| macOS Intel / Apple Silicon | `macos-amd64.tar.gz`, `macos-arm64.tar.gz` |

### Verificar la descarga

Compara el hash SHA-256 del paquete con `SHA256SUMS.txt` antes de ejecutarlo:

| Sistema | Comando |
|---|---|
| Linux | `sha256sum -c SHA256SUMS.txt --ignore-missing` |
| macOS | `shasum -a 256 <archivo>` |
| Windows PowerShell | `Get-FileHash -LiteralPath '<archivo>' -Algorithm SHA256` |

En macOS y Windows, compara el hash impreso con `SHA256SUMS.txt` y vuelve a descargar si difiere. SmartScreen puede avisar en binarios sin firma; déjalo activado y, si quieres, verifica el origen en GitHub:

```sh
gh attestation verify '<archivo>' --repo bitebait/otz
```

### Compilar desde el código fuente

Instala Git y la versión de Go indicada en [go.mod](https://github.com/bitebait/otz/blob/main/go.mod), clona el repositorio y compila:

```sh
git clone https://github.com/bitebait/otz.git
cd otz
```

| Sistema | Comando | Ejecutable |
|---|---|---|
| Linux / macOS | `./build.sh` o `make build` | `./otz` |
| Windows | `.\build.bat` | `.\otz.exe` |

## Prueba local con SQLite

Antes de iniciar una prueba local, bloquea los puertos TCP `7171` y `7172` en el firewall o ejecuta OTZ limitado a loopback. La plantilla inicial activa Account Manager (`1` / `1`).

**Linux o macOS**

```bash
TFS_FORCE_LOOPBACK=1 ./otz
```

**Windows (PowerShell)**

```powershell
$env:TFS_FORCE_LOOPBACK = '1'
.\otz.exe
```

Con los puertos bloqueados en el firewall también puedes ejecutar `./otz` directamente o hacer doble clic en `otz.exe` en Windows (si falla al arrancar, la ventana queda abierta para leer el mensaje).

Sin `--config`, OTZ crea `config.lua` desde `config.lua.dist` e inicializa `theforgottenserver.s3db` desde `schemas/sqlite.sql` si falta. Para crear una base SQLite en otra ruta sin sobrescribir archivos existentes, ejecuta `./otz --init-sqlite local.s3db` y ajusta `sqlFile`.

Conecta tu cliente 8.60 a `127.0.0.1:7171` y entra con cuenta `1` y contraseña `1`.

## MySQL o MariaDB

Para un servidor nuevo, importa `schemas/mysql.sql` en una base vacía y crea un usuario dedicado para OTZ. Copia `config.lua.dist` a `config.lua`, define `sqlType = "mysql"` y completa `sqlHost`, `sqlPort`, `sqlDatabase`, `sqlUser` y `sqlPass`.

Para una base TFS 0.4 existente, sigue [Migración desde TFS 0.4](/es/docs/migration/).

## Sitio de cuentas externo (AAC)

OTZ incluye solo el motor del servidor y comparte MySQL o MariaDB (`schemas/mysql.sql`) con los [AAC probados](/es/docs/migration/#sitios-de-cuentas-aac).

### Ejemplo rápido con MyAAC

1. Con la base MySQL o MariaDB preparada arriba, configura `config.lua` (desactiva el Account Manager del juego y alinea el hash de contraseña y el estado):

```lua
accountManager = false
sqlType = "mysql"
sqlHost = "127.0.0.1"
sqlPort = 3306
sqlUser = "otz"
sqlPass = "<tu_clave_de_bd>"
sqlDatabase = "forgottenserver"
encryptionType = "bcrypt"
statusTimeout = 5000
```

2. En MyAAC (`config.local.php`), apunta `server_path` a la carpeta de OTZ para que lea `config.lua` y `data/`:

```php
<?php
$config['server_path'] = '/srv/otz/';
$config['client'] = '860';
$config['character_towns'] = [1];
```

Usa el instalador de MyAAC para crear los personajes modelo de vocación (`Sorcerer Sample`, `Druid Sample`, `Paladin Sample`, `Knight Sample`) y revísalos en **Admin Panel -> Settings -> Create Character**. Antes de abrir al público, cambia o elimina la cuenta `1`/`1`, sirve la web por HTTPS, mantén cerrado el puerto `3306` y ejecuta `./otz --check`.

Para Docker Compose con AAC, consulta [Operación y Docker](/es/docs/operations/#sitio-de-cuentas-externo-aac).

## Comprobación de solo lectura (`--check`)

Ejecuta `./otz --check` (`.\otz.exe --check` en Windows) para validar config, mapa, objetos, scripts Lua, tablas SQL y codificación de texto en modo solo lectura, sin abrir puertos. Usa `--help` para ver todas las opciones.

Para ver todas las claves y valores por defecto disponibles, consulta la [Referencia de config.lua](/es/docs/configuration/).

¿Listo para abrir el servidor a los jugadores? Continúa en [Operación y Docker](/es/docs/operations/).
