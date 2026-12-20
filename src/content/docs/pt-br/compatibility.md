---
title: "Compatibilidade"
description: "Revisões antigas TFS 0.4 validadas (r3749 a r3973), recursos opt-in no config.lua, suporte a SQLite, MySQL e MariaDB, sites AAC e proteções integradas."
lang: "pt-BR"
sidebar:
  label: "Compatibilidade"
---

<!-- source: docs/pt-BR/COMPATIBILITY.md -->

OTZ é a solução moderna definitiva para servidores 8.60, compatível com datapacks antigos (TFS 0.4, revs r3749 a r3973 e opt-ins). Seus arquivos ficam intactos para validar uma cópia com `--check` e voltar quando quiser; r3777 é a referência para datapacks, config.lua, schemas SQL e API Lua (1.499/1.500 itens na matriz e 399 APIs Lua).

## Datapacks TFS 0.4

O OTZ suporta SQLite, MySQL (modo estrito) e MariaDB em servidores TFS 0.4 (8.60). A tabela abaixo registra as combinações já validadas em testes ponta a ponta automatizados (boot, login, movimento, combate, NPCs e persistência após reinício):

| Revisão | SQLite | MySQL | MariaDB | Notas |
|---|---|---|---|---|
| `r3777` | Testado | - | Testado | Referência de API e comportamento. |
| `r3884` | Testado | Testado | Testado | Compatível com `items.xml` e parâmetros opcionais Lua da `r3884`. |
| `r3973` | Testado | - | - | Datapack 8.60 original validado. |
| `r3749` | Testado* | - | - | Remova a vírgula sobrando em `data/lib/000-constant.lua` na cópia. |

Células com `-` ainda não têm uma suíte ponta a ponta dedicada; o suporte geral ao banco permanece ativo.

Rode `./otz --check` antes de ligar o servidor. Ele aponta erros de Lua e de datapack com arquivo e linha. Os executáveis para macOS (Apple Silicon e Intel) ainda aguardam mais testes ponta a ponta da comunidade.

### Notas para scripts Lua da `r3884`

- `getPlayerSkillLevel(cid, skill)` retorna a skill base por padrão (passe `false` como terceiro argumento para skill efetiva). Em `getCreatureMaxHealth`, `getCreatureMaxMana` e `getPlayerSoul`, passe `true` como segundo argumento para o valor base.
- `getTownTemplePosition` lê o ID da cidade no primeiro argumento.
- `dodirectory` carrega scripts Lua a partir de `dataDirectory` (passe `true` como segundo argumento para subpastas; links simbólicos dentro do datapack são recusados).

## Estabilidade e proteções integradas

O OTZ preserva a jogabilidade 8.60 com foco em segurança, persistência atômica e estabilidade em execução.

| Área | Como o OTZ opera |
|---|---|
| Isolamento de entrada Lua | Trata entradas de jogadores em livros, reportes, opcodes, talkactions e NPCs só como texto, nunca como código. |
| Consultas SQL e escape | Usa gravações parametrizadas e escape seguro, inclusive no SQLite e em curingas LIKE. |
| Validação de pacotes e mapas | Aplica checagens estritas de tamanho, cálculos e profundidade de containers, encerrando sessões malformadas. |
| Saves atômicos de economia | Grava trades, vendas de casas, banco, correio e guerras de guilda em transação SQL única com reversão em erro. |
| Proteção de itens em casas | Resgata itens móveis de containers fixos removidos para o piso da casa ou Depot, ou isola a casa com segurança. |
| Reloads e loops seguros | Mantém a configuração anterior se o reload falhar e corta loops de teleporte ou NPC com segurança. |
| Bans e visibilidade | Revalida bans persistidos no banco de dados e aplica checagens de visibilidade para criaturas invisíveis e Ghost Mode. |
| Admin e limites por IP | Restringe Admin e Manager a 127.0.0.1 por padrão e limita tabelas de rastreamento por IP. |
| Combate, frags e visão | Aplica dia de frag de 86400 s, regras consistentes de skull e checagem de visão entre andares. |
| Comandos, logs e codificação | Valida /attr e /reload mods, cria logs/talkactions/ automaticamente e converte acentos Latin-1 com segurança. |

<a id="otx2-e-tfs-037"></a>

## Limites atuais: OTX2 e TFS 0.3.7

- **TFS 0.3.7:** [recursos opcionais](/pt-br/docs/migration/#recursos-nativos-e-opcionais) selecionados (Cast, monstros em fields) têm cobertura de testes automatizados; um teste completo com datapack 0.3.7 ainda está pendente.
- **OTX2:** chaves opcionais selecionadas existem no `config.lua`; compatibilidade completa com datapacks OTX2 ainda não foi validada.

## Sites de contas (AAC)

Veja [Sites de contas (AAC)](/pt-br/docs/migration/#sites-de-contas-aac) para configurações validadas com MyAAC + Gesior Shop System, Gesior2012 e Znote AAC (`TFS_03`).

## Codificação de texto

Clientes 8.60 oficiais usam ISO-8859-1 (Latin-1), cobrindo acentos de português, espanhol, francês e alemão. Clientes OTClient em UTF-8 também exibem polonês, russo e idiomas asiáticos.

- `clientEncoding = "latin1"` (padrão em novas configs): converte texto UTF-8 e nomes acentuados para Latin-1 preservando bytes Latin-1 antigos.
- `clientEncoding = "raw"` (padrão quando omitido em configs antigas): mantém os bytes originais para datapacks legados ou OTClient UTF-8.

Teste sempre ajustes de codificação em uma cópia antes de aplicar em produção seguindo [Migração do TFS 0.4](/pt-br/docs/migration/).
