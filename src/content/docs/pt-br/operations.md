---
title: "Operação e Docker"
description: "Rode o OTZ em VPS com Docker Compose ou systemd, configure firewall, backups e monitoramento."
lang: "pt-BR"
sidebar:
  label: "Operação e Docker"
---

<!-- source: docs/pt-BR/OPERATIONS.md -->

Veja como colocar o OTZ em produção com Docker Compose ou `systemd`. Os arquivos prontos ficam na pasta `deploy/` do repositório. Para teste local, veja [Instalação](/pt-br/docs/install/).

## Perfil de produção

`deploy/config.production.lua` adiciona proteções de produção sem mudar seu mapa, banco ou IP público. O Docker Compose aplica esse perfil depois do `config.lua`; em instalação nativa, copie as opções desejadas para o fim do `config.lua`. A lista completa de chaves, padrões e flags de CLI está na [Referência do config.lua](/pt-br/docs/configuration/).

| Área | Opções principais | Para que serve |
|---|---|---|
| Limites de rede | `maxPacketsPerSecond`, `maxConnectionsPerIP`, `maxConnections`, `firstPacketTimeoutMs`, `readTimeoutMs`, `writeTimeoutMs`, `loginBlockSameProtocol` | Limita pacotes por sessão, conexões por IP e prazos de conexão, bloqueia o IP em todos os protocolos e limita logins simultâneos por IP. |
| Account Manager | `accountManager`, `accountManagerMaxAccountsPerIP`, `accountManagerWindowSeconds` | O perfil mantém o Account Manager ligado (`accountManager = true`, 5 contas novas por IP por hora). Use `accountManager = false` quando um AAC cuida do cadastro. |
| Nomes e outfits | `reservedNamePatterns`, `forbiddenNames`, `deletePlayersWithMonsterName`, `enforceOutfitColorMax`, `inviteExhaustMs` | Bloqueia nomes reservados e de monstros, recusa cores de outfit inválidas e limita convites de party. |
| Limite por tile | `tileLimit`, `protectionTileLimit`, `houseTileLimit` | Limita pilhas de itens em tiles comuns, protection zones e casas. |
| Senhas | `encryptionType = "bcrypt"`, `bcryptUpgradeOnLogin`, `bcryptLegacyType` | Grava senhas novas com `bcrypt` e atualiza hashes antigos no login. |
| Monitoramento | `metricsListen`, `enablePprof`, `slowScriptThresholdMs`, `slowTickThresholdMs` | Ativa `/metrics` em loopback e registra scripts Lua ou ticks lentos. |
| PROXY protocol | `proxyProtocol`, `proxyTrustedCIDRs` | Opcional; ative apenas atrás de proxy ou proteção DDoS confiável. |

### Senhas

Antes de ativar `bcrypt` em um banco existente, confirme que seu AAC aceita `bcrypt` e que `accounts.password` suporta pelo menos 60 caracteres. Faça backup antes. Se `server_config.encryption` estiver ausente, defina `bcryptLegacyType` antes de ativar `bcryptUpgradeOnLogin`.

### Limites de conexão e flood

- Aumente `maxConnectionsPerIP` se jogadores compartilham um IP público (NAT ou LAN).
- As tabelas de limite de conexão e de cota do Account Manager param em 65.536 IPs rastreados, para um flood não crescer sem teto.
- Combine `proxyProtocol = true` com uma lista explícita em `proxyTrustedCIDRs` atrás de um proxy, e use a filtragem de rede do provedor contra flood volumétrico.

## Teste local com Docker Compose

Copie `.env.example` para `.env` e defina `OTZ_DB_PASSWORD`. No Linux e no macOS, execute `chmod 600 .env` antes de editá-lo. Na raiz do repositório, os mesmos comandos valem no Linux, macOS e Windows:

```bash
docker compose -f docker-compose.local.yml up -d --build
docker compose -f docker-compose.local.yml logs --tail=100
docker compose -f docker-compose.local.yml stop
docker compose -f docker-compose.local.yml down
```

Conecte seu cliente 8.60 em `127.0.0.1:7171`. `logs` mostra a inicialização, `stop` para mantendo o banco e `down` remove contêineres e redes. Se este `.env` também fixar uma tag `OTZ_IMAGE` publicada, comente essa linha antes de `up -d --build` para a compilação local não reetiquetar a imagem publicada.

## Docker Compose (VPS)

Teste o Compose preso em loopback (`127.0.0.1`) até trocar a senha ou remover o Account Manager inicial (`1`/`1`).

1. Copie `.env.example` para `.env` e defina `OTZ_DB_PASSWORD`. No Linux e no macOS, execute `chmod 600 .env` antes de editá-lo.
2. Defina `OTZ_PUBLIC_IP` (`127.0.0.1` no teste inicial, depois o IP público da VPS).
3. Copie `docker-compose.yml` para `docker-compose.loopback.yml`, adicione `127.0.0.1:` na frente das duas portas do OTZ e teste:

```bash
docker compose -f docker-compose.loopback.yml config --no-interpolate
docker compose -f docker-compose.loopback.yml up -d --build
docker compose -f docker-compose.loopback.yml ps
docker compose -f docker-compose.loopback.yml logs --tail=100
```

4. Se quiser rodar `--check` dentro do contêiner:

```bash
docker compose run --rm otz --check --config=/etc/otz/config.lua
```

5. Depois de proteger a conta `1`/`1` e configurar o firewall, coloque o IP público no `.env` e rode `docker compose up -d` no `docker-compose.yml` original.

O Compose executa o OTZ sem root (`UID 65532`), monta `./data` e `./mods` como somente leitura, mantém o MariaDB em rede interna (porta `3306` nunca publicada) e aguarda até cinco minutos (`stop_grace_period: 5m`) para salvar ao parar.

Como alternativa a compilar na VPS com `--build`, você pode usar a imagem oficial no GitHub Container Registry com versão fixa (`ghcr.io/bitebait/otz:v0.2.0`; evite `:latest` em produção).

| Variável no `.env` | Para que serve |
|---|---|
| `OTZ_PUBLIC_IP` | IP público anunciado aos clientes (obrigatório). |
| `OTZ_DB_PASSWORD` | Senha do banco (obrigatória; use aspas simples com símbolos). |
| `OTZ_LOGIN_PORT`, `OTZ_GAME_PORT` | Portas de login e jogo (padrão `7171` e `7172`). |
| `OTZ_CONFIG_FILE` | Arquivo base de configuração (padrão `./config.lua.dist`). |
| `OTZ_IMAGE` | Tag ou digest opcional da imagem publicada (`ghcr.io/bitebait/otz:v0.2.0`). Padrão: compilar `otz:local`. |
| `OTZ_PRODUCTION_CONFIG` | Caminho opcional para perfil de produção customizado. |
| `OTZ_GOMEMLIMIT`, `MARIADB_BUFFER_POOL`, `MARIADB_MAX_CONNECTIONS` | Limites de memória e conexões. |

### Memória por porte de VPS

Pontos de partida para um datapack pequeno (deixe folga para o sistema operacional e tamanho do mapa):

| RAM da VPS | `OTZ_GOMEMLIMIT` | `MARIADB_BUFFER_POOL` | `MARIADB_MAX_CONNECTIONS` |
|---|---|---|---|
| 2 GB | `768MiB` | `192M` | `40` |
| 4 GB | `2048MiB` | `384M` | `60` |
| 8 GB | `4096MiB` | `768M` | `100` |

Meça picos reais de RAM e pausas de memória (GC) com seu mapa e carga esperada, ajustando `OTZ_GOMEMLIMIT` aos poucos se necessário. O `.env` de exemplo define `OTZ_GOMEMLIMIT=768MiB`. Comente essa linha e deixe `GOGC` e `GOMEMLIMIT` sem valor para o OTZ ajustar o GC uma vez após o boot quando a memória viva passar de 768 MiB (piso 60).

### Comandos do dia a dia

| Tarefa | Comando |
|---|---|
| Ver status | `docker compose ps` |
| Ler logs | `docker compose logs --tail=100` |
| Parar salvando tudo | `docker compose stop` |
| Atualizar (build local) | `docker compose up -d --build` depois do backup. |
| Atualizar (imagem publicada) | Defina `OTZ_IMAGE` e rode `docker compose pull otz` e, na linha seguinte, `docker compose up -d --no-build`. Veja [Atualizar o OTZ](/pt-br/docs/upgrading/) depois do backup. |

### Site de contas externo (AAC)

Conecte o contêiner do AAC à rede interna do Compose (`<projeto>_backend`) usando um usuário próprio no `mariadb:3306`. Mantenha a porta `3306` fechada, sirva o AAC em HTTPS, defina `accountManager = false`, alinhe `encryptionType`, monte `./data` como somente leitura e mantenha o intervalo de consulta de status igual ou maior que `statusTimeout` (padrão `5000` ms).

## Linux sem Docker (`systemd`)

Rode o OTZ com um usuário dedicado sem privilégios (nunca como `root`):

1. Crie o usuário `otz` e a pasta `/var/lib/otz` com `data/`, `mods/` e o banco SQLite (se usar). Coloque a configuração em `/etc/otz/config.lua`.
2. Copie o binário para `/usr/local/bin/otz` e `deploy/otz.service` para `/etc/systemd/system/otz.service`.
3. Valide como usuário `otz`: `otz --check --config=/etc/otz/config.lua`.
4. Recarregue e inicie: `sudo systemctl daemon-reload && sudo systemctl enable --now otz`.

A unit define `LimitNOFILE=65535` e `TimeoutStopSec=300s` para salvar com segurança. Nunca encerre o OTZ com `kill -9`.

## Rede e firewall

- Libere na internet apenas TCP `7171` (login), TCP `7172` (jogo) e SSH com chave.
- Nunca exponha `3306` (banco) nem `9090` (métricas).
- Nunca deixe `TFS_FORCE_LOOPBACK=1` ativo em produção.

## Backups

`deploy/backup-safe.sh` gera backups online consistentes para SQLite (`sqlite3`) ou MariaDB InnoDB (`mariadb-dump` com arquivo `.cnf` para não expor senha na linha de comando):

```bash
deploy/backup-safe.sh sqlite  /var/lib/otz/theforgottenserver.s3db /backups/otz-$(date +%F).s3db
deploy/backup-safe.sh mariadb /etc/otz/backup.cnf forgottenserver  /backups/otz-$(date +%F).sql
```

`deploy/backup-safe.sh` é para hosts Linux e macOS com Bash. No Docker Compose (Linux, macOS e Windows), rode `docker compose stop otz` para manter o MariaDB no ar e exporte com um comando por linha. Para copiar o volume offline, rode `docker compose stop` em vez destes comandos:

```bash
docker compose exec mariadb mariadb-dump --single-transaction --routines --triggers --result-file=/tmp/otz.sql -u otz -p forgottenserver
docker compose cp mariadb:/tmp/otz.sql ./otz.sql
docker compose exec mariadb rm -f /tmp/otz.sql
```

No Linux e no macOS, restrinja as permissões do dump com `chmod 600 ./otz.sql`.

Para MySQL, mantenha `mysqldump`. Agende backups diários (cron ou systemd timer), copie para fora da VPS, inclua `config.lua`, `data/` e `mods/` e teste restaurações periodicamente.

## Monitoramento

Defina `metricsListen = "127.0.0.1:9090"` para diagnósticos em loopback:

- `GET /healthz`: checagem simples de saúde.
- `GET /metrics`: métricas Prometheus de saves do mundo (`tfs_world_save_total`, duração por fase), memória e pausas de memória (GC) do Go (`tfs_go_memory_managed_bytes`, `tfs_go_gc_heap_live_bytes`, `tfs_go_gc_pause_seconds`), latência de agendador e duração de tarefas (`tfs_dispatch_task_duration_seconds`).
- `deploy/grafana-dashboard.json`: painel Grafana pronto para importar.
- `slowScriptThresholdMs` e `slowTickThresholdMs`: registram scripts Lua e ticks acima do limite em milissegundos.

Em instalação nativa, leia as métricas remotas por túnel SSH (`ssh -L 9090:127.0.0.1:9090 usuario@vps`) em vez de abrir a porta `9090`. No Docker Compose essa porta fica no loopback do contêiner e não é publicada, então o coletor precisa compartilhar a rede do contêiner do OTZ. Mantenha `enablePprof = false` fora de investigações pontuais.

## Encerramento limpo

`SIGTERM` e `Ctrl+C` finalizam tarefas pendentes e salvam jogadores, casas e mundo antes de sair (`0` em sucesso, `1` se o save falhar). Aguarde o encerramento e confirme o save no log antes de copiar o banco.

Reporte vulnerabilidades em sigilo em [Segurança](/pt-br/docs/security/).
