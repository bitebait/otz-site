---
title: "Compatibilidade"
description: "Revisões TFS 0.4 testadas, bancos suportados, correções herdadas, AACs e limites atuais."
lang: "pt-BR"
sidebar:
  label: "Compatibilidade"
---

<!-- source: docs/pt-BR/COMPATIBILITY.md -->

O OTZ implementa o protocolo 8.60 e o comportamento do TFS 0.4 usando `r3777` como referência para datapacks, `config.lua`, schemas SQL e API Lua. Para cobertura linha a linha, consulte a [matriz técnica de compatibilidade](https://github.com/bitebait/otz/blob/main/scripts/compat/MATRIX.md).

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

## Correções herdadas do TFS 0.4

O OTZ preserva a jogabilidade 8.60 e fecha falhas clássicas de segurança, persistência e estabilidade do TFS 0.4.

| Área | O que falhava no TFS 0.4 | Como o OTZ resolve |
|---|---|---|
| Injeção de código Lua | Textos em livros, reportes, opcodes, talkactions e NPCs podiam rodar como Lua. | Trata entrada do jogador só como texto, nunca código. |
| SQL injection e escape | Consultas concatenadas, escape falho no SQLite e curingas `LIKE` sem escape. | Gravações parametrizadas e escape seguro. |
| Pacotes e mapas malformados | Estouros de buffer, queda com pacote truncado e recursão sem limite. | Valida tamanhos e limites e encerra sessões inválidas. |
| Dupes de economia | Saves separados em trade, casas, banco, mail e guerras de guilda. | Transação SQL atômica única com reversão em erro. |
| Perda de itens em casas | Itens móveis em containers fixos removidos sumiam no boot. | Resgata para o piso da casa ou Depot, ou isola a casa com segurança. |
| Crashes em reload e loops | Reload quebrado, divisão por zero e loops de teleporte ou NPC derrubavam o servidor. | Mantém a config anterior se o reload falhar e corta loops. |
| Bans e privacidade de GM | Bans checavam ID de memória; monstros invisíveis e GMs em Ghost Mode vazavam. | Revalida bans persistidos e bloqueia vazamento de visibilidade. |
| Admin e proteção por IP | Admin/Manager aceitavam acesso remoto; tabela de IPs crescia sem limite. | Restringe Admin/Manager a `127.0.0.1` e limita tabelas por IP. |
| Combate, Frags e loot | Dia de frag curto (84600 s), Red Skull indevida e falha de visão entre andares. | Usa dia de 86400 s, regras fiéis de skull e visão por andar. |
| Comandos, logs e acentos | `/attr` invertido, `/reload mods` falho, pasta de log ausente e acentos quebrados. | Corrige `/attr` e `/reload`, cria `logs/talkactions/` e converte Latin-1. |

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
