---
title: "Contribuir"
description: "Compile o OTZ pelo código-fonte, rode testes e benchmarks locais e envie melhorias."
lang: "pt-BR"
sidebar:
  label: "Contribuir"
---

Siga o [código de conduta](https://github.com/bitebait/otz/blob/main/CODE_OF_CONDUCT.md) ao participar. Agentes de código também devem ler [AGENTS.md](https://github.com/bitebait/otz/blob/main/AGENTS.md) (também importado por [CLAUDE.md](https://github.com/bitebait/otz/blob/main/CLAUDE.md)); os mesmos padrões de engenharia, testes e compatibilidade valem para contribuições com apoio de IA.

Para mudanças amplas, abra uma issue antes para alinhar o escopo.

## Compilar e testar

Você só precisa da versão do Go indicada em [go.mod](https://github.com/bitebait/otz/blob/main/go.mod), sem ambiente de compilação C++.

```sh
go build ./cmd/otz
go test ./...
go test -race ./...
```

Formate o código Go com `gofmt -s` e rode `go vet ./...`. Inclua teste de regressão para cada correção, mantenha testes determinísticos e justifique qualquer nova dependência (a licença precisa ser compatível com `GPL-3.0-or-later` e registrada em [NOTICE](https://github.com/bitebait/otz/blob/main/NOTICE)).

## Testes locais com Docker

Copie `.env.example` para `.env` e defina `OTZ_DB_PASSWORD`. No Linux e no macOS, execute `chmod 600 .env` antes de editá-lo. Na raiz do repositório, no Linux, macOS ou Windows:

```bash
docker compose -f docker-compose.local.yml up -d --build
```

Isso sobe OTZ e MariaDB apenas em `127.0.0.1:7171`. Para parar mantendo o banco:

```bash
docker compose -f docker-compose.local.yml stop
```

No Linux, você pode rodar uma checagem ponta a ponta descartável com `bash deploy/docker-smoke.sh`.

<a id="local-benchmarks"></a>

## Benchmarks locais

Rode microbenchmarks na raiz do repositório em uma máquina ociosa usando a mesma toolchain do Go e as mesmas opções entre revisões:

```sh
make bench > before.txt
make bench > after.txt
benchstat before.txt after.txt
```

Para medições ponta a ponta, rode o OTZ em loopback com uma cópia do datapack e do banco e defina `metricsListen = "127.0.0.1:9090"`. Colete amostras Prometheus em `http://127.0.0.1:9090/metrics` com a mesma carga e as mesmas contas nas duas versões, e compare memória, pausas de memória (GC) e percentis de duração das tarefas:

```text
histogram_quantile(0.99, sum by (le) (rate(tfs_dispatch_task_duration_seconds_bucket[1m])))
```

Registre sempre revisão, datapack, banco de dados, CPU, versão do Go e cenário junto com o resultado.

## Compatibilidade e documentação

- Mantenha protocolo 8.60, datapack, `config.lua`, schemas SQL e API Lua compatíveis com o TFS 0.4.
- Documente diferenças intencionais de comportamento na [matriz de compatibilidade](https://github.com/bitebait/otz/blob/main/scripts/compat/MATRIX.md) e atualize `CHANGELOG.md` para mudanças visíveis a admins.
- Nunca envie senhas, arquivos `.env`, bancos reais ou arquivos proprietários em commits ou issues.
- Ajude com guias, traduções (EN, ES, PT-BR) e relatos de bugs no [GitHub Issues](https://github.com/bitebait/otz/issues). Relate vulnerabilidades em sigilo em [Segurança](/pt-br/docs/security/).

Contribuições são distribuídas sob [GPL-3.0-or-later](https://github.com/bitebait/otz/blob/main/LICENSE).
