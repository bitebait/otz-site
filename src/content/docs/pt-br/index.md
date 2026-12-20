---
title: "Documentação do OTZ"
description: "Instale, migre, configure e opere um servidor OpenTibia 8.60 no OTZ com datapacks antigos TFS 0.4 (r3749 a r3973 + opt-ins)."
lang: "pt-BR"
sidebar:
  label: "Visão geral"
---

<!-- source: docs/README.md -->

OTZ é a solução moderna definitiva para servidores 8.60, compatível com datapacks antigos (TFS 0.4, revs r3749 a r3973 e opt-ins). Seu datapack fica intacto para testar numa cópia e voltar quando quiser. Siga esta ordem para ir de um teste local a um servidor no ar:

1. [Instalação](/pt-br/docs/install/): baixe o OTZ, confira o arquivo e faça o primeiro teste local.
2. [Migração do TFS 0.4](/pt-br/docs/migration/): valide uma cópia do datapack, do banco de dados e do AAC com `--check`.
3. [Atualizar o OTZ](/pt-br/docs/upgrading/): atualize com segurança entre versões do OTZ com passos de backup e rollback.
4. [Compatibilidade](/pt-br/docs/compatibility/): veja revisões TFS 0.4 validadas, suporte a SQLite, MySQL e MariaDB, proteções integradas e limites atuais (OTX2 e 0.3.7).
5. [Operação e Docker](/pt-br/docs/operations/): publique com Docker Compose ou `systemd`, configure backups e acompanhe `/metrics`.
6. [Referência do config.lua](/pt-br/docs/configuration/): todas as 318 chaves, 20 aliases legados, flags de CLI e opções recarregáveis com `/reload config`.
7. [Segurança](/pt-br/docs/security/): proteja seu servidor e reporte vulnerabilidades em sigilo.
8. [Contribuir](/pt-br/docs/contributing/): compile pelo código-fonte, rode testes e envie melhorias.
