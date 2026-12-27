---
title: "Instalação"
description: "Baixe, confira e inicie o OTZ no Windows, Linux, macOS ou Docker."
lang: "pt-BR"
sidebar:
  label: "Instalação"
---

<!-- source: docs/pt-BR/INSTALL.md -->

Use seu próprio cliente 8.60 para o primeiro login.

## Baixar o OTZ

Baixe o pacote do seu sistema no [GitHub Releases](https://github.com/bitebait/otz/releases/latest) e extraia em uma pasta com permissão de escrita. O pacote traz o executável, `config.lua.dist`, um datapack mínimo de teste, `mods/` e os schemas SQL.

| Sistema | Sufixo do pacote |
|---|---|
| Windows x86-64 | `windows-amd64.zip` |
| Linux x86-64 / ARM64 | `linux-amd64.tar.gz`, `linux-arm64.tar.gz` |
| macOS Intel / Apple Silicon | `macos-amd64.tar.gz`, `macos-arm64.tar.gz` |

### Conferir o arquivo baixado

Compare o hash SHA-256 do pacote com o arquivo `SHA256SUMS.txt` antes de executar:

| Sistema | Comando |
|---|---|
| Linux | `sha256sum -c SHA256SUMS.txt --ignore-missing` |
| macOS | `shasum -a 256 <arquivo>` |
| Windows PowerShell | `Get-FileHash -LiteralPath '<arquivo>' -Algorithm SHA256` |

No macOS e no Windows, compare o hash exibido com `SHA256SUMS.txt` e baixe de novo se for diferente. O SmartScreen do Windows pode avisar em binários sem assinatura; mantenha-o ligado e, se quiser, confira a procedência no GitHub:

```sh
gh attestation verify '<arquivo>' --repo bitebait/otz
```

### Compilar a partir do código-fonte

Instale Git e a versão do Go listada em [go.mod](https://github.com/bitebait/otz/blob/main/go.mod), clone o repositório e compile:

```sh
git clone https://github.com/bitebait/otz.git
cd otz
```

| Sistema | Comando | Executável |
|---|---|---|
| Linux / macOS | `./build.sh` ou `make build` | `./otz` |
| Windows | `.\build.bat` | `.\otz.exe` |

## Teste local com SQLite

Antes de iniciar um teste local, bloqueie as portas TCP `7171` e `7172` no firewall ou rode o OTZ restrito ao loopback. O modelo inicial ativa o Account Manager (`1` / `1`).

**Linux ou macOS**

```bash
TFS_FORCE_LOOPBACK=1 ./otz
```

**Windows (PowerShell)**

```powershell
$env:TFS_FORCE_LOOPBACK = '1'
.\otz.exe
```

Com as portas bloqueadas no firewall, você também pode rodar `./otz` direto ou dar duplo clique em `otz.exe` no Windows (em caso de erro ao iniciar, a janela permanece aberta para leitura).

Sem `--config`, o OTZ cria `config.lua` a partir de `config.lua.dist` e inicializa `theforgottenserver.s3db` usando `schemas/sqlite.sql` se o banco não existir. Para criar um SQLite em outro caminho sem sobrescrever arquivos existentes, rode `./otz --init-sqlite local.s3db` e ajuste `sqlFile`.

Conecte seu cliente 8.60 em `127.0.0.1:7171` e entre com conta `1` e senha `1`.

## MySQL ou MariaDB

Em um servidor novo, importe `schemas/mysql.sql` em um banco vazio e crie um usuário dedicado para o OTZ. Copie `config.lua.dist` para `config.lua`, defina `sqlType = "mysql"` e preencha `sqlHost`, `sqlPort`, `sqlDatabase`, `sqlUser` e `sqlPass`.

Para um banco TFS 0.4 existente, siga [Migração do TFS 0.4](/pt-br/docs/migration/).

## Site de contas externo (AAC)

O OTZ entrega apenas a engine do servidor e compartilha MySQL ou MariaDB (`schemas/mysql.sql`) com os [AACs testados](/pt-br/docs/migration/#sites-de-contas-aac).

### Exemplo rápido com MyAAC

1. Usando o banco MySQL ou MariaDB preparado acima, configure o `config.lua` (desative o Account Manager do jogo e alinhe o hash de senha e o status):

```lua
accountManager = false
sqlType = "mysql"
sqlHost = "127.0.0.1"
sqlPort = 3306
sqlUser = "otz"
sqlPass = "<sua_senha_do_banco>"
sqlDatabase = "forgottenserver"
encryptionType = "bcrypt"
statusTimeout = 5000
```

2. No MyAAC (`config.local.php`), aponte `server_path` para a pasta do OTZ para que ele leia `config.lua` e `data/`:

```php
<?php
$config['server_path'] = '/srv/otz/';
$config['client'] = '860';
$config['character_towns'] = [1];
```

Use o instalador do MyAAC para criar os personagens modelo de vocação (`Sorcerer Sample`, `Druid Sample`, `Paladin Sample`, `Knight Sample`) e confira em **Admin Panel -> Settings -> Create Character**. Antes de abrir ao público, troque ou remova a conta `1`/`1`, publique o site em HTTPS, mantenha a porta `3306` fechada e rode `./otz --check`.

Para Docker Compose com AAC, veja [Operação e Docker](/pt-br/docs/operations/#site-de-contas-externo-aac).

## Verificação somente leitura (`--check`)

Rode `./otz --check` (`.\otz.exe --check` no Windows) para validar config, mapa, itens, scripts Lua, tabelas SQL e codificação de texto em modo somente leitura, sem abrir portas. Use `--help` para ver todas as flags.

Para ver todas as chaves e padrões disponíveis, consulte a [Referência do config.lua](/pt-br/docs/configuration/).

Pronto para abrir o servidor aos jogadores? Siga para [Operação e Docker](/pt-br/docs/operations/).
