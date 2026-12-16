---
title: "Migração do TFS 0.4"
description: "Valide uma cópia do datapack, banco de dados e site AAC do seu servidor TFS 0.4 no OTZ."
lang: "pt-BR"
sidebar:
  label: "Migração do TFS 0.4"
---

<!-- source: docs/pt-BR/MIGRATION.md -->

O OTZ segue o TFS 0.4 (`r3777` como referência, com quatro revisões testadas em [Compatibilidade](/pt-br/docs/compatibility/#datapacks-tfs-04)). Sempre teste em uma **cópia** do datapack e do banco antes de migrar um servidor em produção. Se você vem do OTX2, confira a [compatibilidade atual com OTX2 e TFS 0.3.7](/pt-br/docs/compatibility/#otx2-e-tfs-037) primeiro.

## Preparar e validar uma cópia

1. **Backup e cópia.** Pare o servidor e pause gravações do site AAC. Copie o banco de dados, `config.lua`, `data/` e `mods/` para uma pasta separada de teste. No SQLite, conclua qualquer checkpoint WAL pendente antes de copiar.
2. **Estrutura intacta.** Mantenha o mapa `.otbm` junto com os arquivos de casas e spawns. Crie uma pasta `mods/` vazia se o servidor não usa mods.
3. **Rodar `--check` (somente leitura).** Aponte `sqlType` e as credenciais do `config.lua` para a cópia e execute:

```bash
./otz --check --config config.lua
```

No Windows PowerShell, rode `.\otz.exe --check --config config.lua`. Corrija erros e leia os avisos (incluindo tabelas SQL extras de scripts ou plugins do AAC). Saída `0` indica sem erros; `1` indica erros encontrados.

No Linux, nomes de arquivo diferenciam maiúsculas e minúsculas. Ao migrar do Windows, rode `./otz --check --fix-case` em um terminal interativo para revisar e confirmar cada renomeação de arquivo. Confira primeiro os nomes das pastas e evite links simbólicos em `dataDirectory`.

4. **Iniciar e testar.** Rode `./otz --config config.lua` na cópia. Teste login, criação de personagem, combate, save, desligamento limpo, reinício, inventário, Depot, casas, guildas e fluxos do AAC.

> **Importe `schemas/mysql.sql` ou `schemas/sqlite.sql` apenas em um banco novo e vazio.** Nunca reaplique em um banco que já possui jogadores.

## Ajustes do banco

- **SQLite:** defina `sqlType = "sqlite"` e aponte `sqlFile` para a cópia do banco (a pasta precisa de permissão de escrita). Use `./otz --init-sqlite` apenas ao começar do zero.
- **MySQL / MariaDB:** defina `sqlType = "mysql"` com `sqlHost`, `sqlPort`, `sqlDatabase`, `sqlUser` e `sqlPass`. Mantenha o modo SQL estrito ativo e `max_allowed_packet` em 16 MiB ou mais quando o salvamento de casas estiver ligado.

No Linux, `sqlHost = "localhost"` usa socket Unix; use `127.0.0.1` para TCP ou o nome do serviço (`mariadb`) no Docker Compose. No Windows, `localhost` usa TCP em `127.0.0.1`.

### Chaves de texto no storage Lua

O storage de criaturas e o storage global aceitam chaves de texto (até 32 caracteres UTF-8) além de chaves numéricas. Colunas inteiras existentes mantêm as chaves numéricas no lugar e salvam chaves de texto nas tabelas auxiliares InnoDB (`otz_player_storage_text`, `otz_global_storage_text`). As tabelas base (`player_storage`, `global_storage`) também precisam usar InnoDB para chaves de texto. Pare todas as instâncias do OTZ antes de editar tabelas auxiliares diretamente.

## Senhas

Mantenha seu `encryptionType` atual durante o teste de migração. Confirme que o site AAC usa o mesmo formato de hash e salt antes de reabrir cadastros. Para adotar `bcrypt` com atualização automática no login, veja [Operação e Docker](/pt-br/docs/operations/#senhas).

## Recursos nativos e opcionais

Recursos padrão do TFS 0.4 e o Cast vêm ligados. Opções do TFS 0.3.7, do OTX2 e controles extras do OTZ ficam desligados até você adicioná-los ao `config.lua`. Quando `encryptionType` é omitido, o padrão da engine é `"sha1"` (`config.lua.dist` traz `"plain"` para teste local; o perfil de produção usa `"bcrypt"`). Veja a [Referência do config.lua](/pt-br/docs/configuration/) para cada chave e padrão, e rode `./otz --check` depois de editar.

## Codificação de texto do cliente

Configs novas a partir de `config.lua.dist` usam `clientEncoding = "latin1"`. Um `config.lua` que omite a chave mantém `"raw"`. Veja [Codificação de texto](/pt-br/docs/compatibility/#codificação-de-texto).

## Sites de contas (AAC)

Testado em MySQL e MariaDB (modo estrito). Valide páginas PHP e formulários no seu ambiente de teste.

| AAC | Status | Observações |
|---|---|---|
| MyAAC + Gesior Shop | Testado | Cadastro, login, loja, rankings e bans validados ponta a ponta. |
| Gesior2012 (`r3703+`) | Testado | Login validado; exige `accounts.email_new_time` inteiro e PHP `bcmath`. |
| Znote AAC (`TFS_03`) | Testado | Cadastro, login, rankings e bans conferidos; alinhe IDs de cidades ao mapa. |

Para notas detalhadas por revisão, consulte a [matriz técnica de compatibilidade](https://github.com/bitebait/otz/blob/main/scripts/compat/MATRIX.md).

## Atualizando de uma versão anterior

Já roda o OTZ e quer atualizar para uma nova versão (como `v0.1.0` para `v0.2.0`)? Siga o guia dedicado [Atualizar o OTZ](/pt-br/docs/upgrading/) com os passos de backup, mudanças por versão e rollback seguro.

## Solução de problemas

| # | Sintoma | Causa | Como resolver |
|---|---|---|---|
| 1 | Banco falha com `sqlHost = "localhost"` | No Linux usa socket Unix; no Docker aponta para o próprio contêiner. | Use `127.0.0.1` para TCP ou `mariadb` no Docker Compose. |
| 2 | Cadastro ou login no AAC falha (`1054 / 42S22`) | Schema ou hash de senha diferente do esperado. | Confira as colunas na cópia e alinhe `encryptionType` com o AAC. |
| 3 | `--check` acusa pasta `mods/` ausente | A pasta `mods/` não existe. | Crie uma pasta `mods/` vazia ou copie a sua. |
| 4 | `Unable to load items (OTB)!` | `items.otb` ausente ou de revisão diferente de `items.xml`. | Copie ambos juntos para `<dataDirectory>items/`. |
| 5 | Mapa não encontrado | `.otbm` fora de `world/` ou `mapName` incorreto. | Coloque mapa, casas e spawns em `world/` e confira `mapName`. |
| 6 | Jogadores externos não conectam | `TFS_FORCE_LOOPBACK=1` ativo ou portas bloqueadas. | Remova `TFS_FORCE_LOOPBACK`, configure o `ip` público e libere TCP `7171`/`7172`. |
| 7 | Erro de `proxyTrustedCIDRs` ao iniciar | `proxyProtocol = true` sem lista de proxies confiáveis. | Informe os CIDRs do proxy ou desative `proxyProtocol`. |
| 8 | Casa colocada em quarentena no boot | Tile ou item removido após editar mapa ou OTB. | Veja o ID da casa no log de boot, ajuste na cópia e reinicie. |
