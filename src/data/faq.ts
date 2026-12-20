import type { Locale } from '../config.ts';

export type FaqItem = { id: string; question: string; answer: string[] };
export type FaqCopy = { title: string; description: string; heading: string; intro: string; items: FaqItem[] };

export const faqPages: Record<Locale, FaqCopy> = {
  "en": {
    "title": "OTZ FAQ: common questions about the 8.60 Go server engine",
    "description": "Direct answers on running TFS 0.4 datapacks with OTZ on Linux, Windows, macOS and Docker, RAM usage, Global Save, AAC compatibility, --check and license.",
    "heading": "Frequently asked questions",
    "intro": "Direct, verifiable answers on running OpenTibia 8.60 servers with OTZ, migrating from TFS 0.4, measuring performance and operating in production.",
    "items": [
      {
        "id": "what-is-otz",
        "question": "What is OTZ, and why use it for an OpenTibia 8.60 server?",
        "answer": [
          "OTZ is an open-source OpenTibia 8.60 server engine written in Go that runs existing TFS 0.4 (`r3749` to `r3973`) datapacks, maps, Lua scripts, SQL databases and AAC websites. It ships as a single executable for Windows, Linux and macOS (plus official Docker images) with managed memory and off-queue handling for network I/O, crypto and world saves.",
          "Across tested TFS 0.4 compatibility items (`1,499/1,500`, including `399` Lua APIs), OTZ focuses on predictable daily operation, safer `/reload`, atomic SQL transactions for economy actions and read-only preflight validation. Explore [Compatibility](/en/docs/compatibility/) or [Download OTZ](/en/download/)."
        ]
      },
      {
        "id": "run-tfs04-linux-docker",
        "question": "Can I run a TFS 0.4 datapack on Linux or Docker with OTZ?",
        "answer": [
          "Yes. OTZ runs TFS 0.4 datapacks (`r3749`, `r3777` reference, `r3884` and `r3973`) natively on Linux (`linux-amd64` and `linux-arm64`) and inside official multi-arch Docker images (`ghcr.io/bitebait/otz`). You keep your `.otbm` map, items, monsters, spells, NPCs and Lua scripts without installing or compiling external system libraries.",
          "For a local Docker Compose stack on Linux, macOS or Windows, copy `.env.example` to `.env`, set `OTZ_DB_PASSWORD` (and run `chmod 600 .env` on Linux and macOS), then run `docker compose -f docker-compose.local.yml up -d --build` to start OTZ and MariaDB bound to `127.0.0.1:7171`. See [Operations and Docker](/en/docs/operations/)."
        ]
      },
      {
        "id": "migrate-tfs04",
        "question": "How do I migrate an existing TFS 0.4 server to OTZ?",
        "answer": [
          "Always migrate on a staging copy of your datapack and database first. Stop the live server to take a clean backup, copy `config.lua`, `data/`, `mods/` and the database to a test folder, validate with `./otz --check --config config.lua`, and start on loopback (`127.0.0.1:7171`) to test gameplay and your AAC before switching players over.",
          "Keep your existing `encryptionType` during validation and never import `schemas/mysql.sql` or `schemas/sqlite.sql` over a database that already holds player data. Follow the 5-step OS checklists in [Migrating from TFS 0.4](/en/docs/migration/)."
        ]
      },
      {
        "id": "ram-and-global-save",
        "question": "How much RAM does OTZ use, and how fast is Global Save?",
        "answer": [
          "On measured `TFS 0.4 r3777` workloads with default `AUTO-GC`, OTZ uses `56.6` to `124.2 MiB` of RAM (RSS) with `300` concurrent bots in a dense arena on bare-metal, keeping game ticks at `p99.9 <= 2 ms` (under `4%` of the `50 ms` tick budget) and memory pauses (`GC`) at `0.200 ms` per phase / `0.221 ms` per cycle.",
          "On a VM with a `64.9 MiB` Global-style map (`3.15M` tiles), OTZ boots in `5.08 s`, runs at `1.36 GiB` RAM and completes end-to-end Global Save in `5.18 ms` (including the SQL commit); with `5` populated houses and nested containers, Global Save completes in `18.05 ms`. When `GOGC` and `GOMEMLIMIT` are left unset, OTZ auto-tunes GC once above `768 MiB` live memory. See [Benchmarks](/en/compare/)."
        ]
      },
      {
        "id": "aac-and-databases",
        "question": "Does OTZ work with MyAAC, Znote AAC, Gesior2012, SQLite, MySQL and MariaDB?",
        "answer": [
          "Yes. OTZ runs on SQLite, MySQL and MariaDB without disabling strict SQL mode, and shares the database with MyAAC + Gesior Shop, Znote AAC (`TFS_03`) and Gesior2012 (`r3703+`).",
          "MyAAC + Gesior Shop and Znote AAC are tested across registration, login, rankings and bans (plus shop on MyAAC); Gesior2012 is tested for login (requiring integer `accounts.email_new_time` and PHP `bcmath`). OTZ defaults to `statusTimeout = 5000` for server lists and supports optional `bcrypt` password upgrades on login. See [Installation](/en/docs/install/) and [Account websites](/en/docs/migration/#account-websites)."
        ]
      },
      {
        "id": "single-binary-vs-go-build",
        "question": "Do I have to compile OTZ, or is there a ready-to-run binary?",
        "answer": [
          "Both options are available. Prebuilt single executables for Windows, Linux and macOS (with `SHA256SUMS.txt` checksums) and official GHCR Docker images run directly without installing system libraries.",
          "If you customize server mechanics in the source code, compiling only requires the Go toolchain listed in `go.mod` and a single command (`go build ./cmd/otz`, `./build.sh` or `.\\build.bat`), with no CMake or external build dependencies. See [Download OTZ](/en/download/) and [Build from source](/en/docs/install/#build-from-source)."
        ]
      },
      {
        "id": "check-and-fix-case",
        "question": "What do `--check` and `--fix-case` do before opening a server?",
        "answer": [
          "`--check` runs a read-only inspection of `config.lua`, map, items, Lua scripts, SQL tables and text encoding without opening network ports, reporting file and line for any issue and returning exit code `0` when clean or `1` when errors are found.",
          "When moving a server folder from Windows to a case-sensitive Linux filesystem, `./otz --check --fix-case --config config.lua` previews each filename case adjustment interactively and asks for confirmation one by one. For a brand-new starter package test, run the first loopback boot first so `config.lua` and SQLite are created before running `--check`. See [Installation](/en/docs/install/)."
        ]
      },
      {
        "id": "config-lua-features",
        "question": "Which 8.60 features are built into `config.lua` without patching the source?",
        "answer": [
          "Cast System (with viewer caps and optional EXP bonus), Guild Wars and UTF-8 text keys in Lua storage (up to `32` characters alongside numeric keys) work out of the box. Optional controls such as AutoLoot, Anti-Push (`antiPushDelay`), monsters walking on fields, abbreviated damage (`k`), absorption caps, `PROXY protocol` and slow-script logging (`slowScriptThresholdMs`) stay off until enabled in `config.lua`.",
          "All `318` canonical `config.lua` keys (`245` reloadable via `/reload config` and `73` restart-only) are documented in the [config.lua Reference](/en/docs/configuration/)."
        ]
      },
      {
        "id": "official-test-server",
        "question": "Is there a live OTZ server I can join to test gameplay?",
        "answer": [
          "Yes. The official public test server runs at `https://test.otzengine.dev` (ports `7171` and `7172`), hosted in Brazil. It is a non-commercial Baiak 8.60 server maintained by the OTZ project so anyone can test NPCs, quests, houses and Cast live and report issues.",
          "You can also browse or submit community servers on the free [Server Directory](/en/servers/), which exists simply to help development by encouraging more people to test real servers and report bugs."
        ]
      },
      {
        "id": "license-and-development",
        "question": "What license does OTZ use, and how can I report issues or contribute?",
        "answer": [
          "OTZ is free and open-source software licensed under `GPL-3.0-or-later`, with all source code hosted on GitHub at `https://github.com/bitebait/otz`.",
          "The project is under active development with AI assistance, backed by automated tests (including Go `-race` checks) and real runs with 8.60 datapacks and AAC sites. Open a GitHub Issue for bugs, join GitHub Discussions for questions and ideas, or follow [Security](/en/docs/security/) for private vulnerability reports."
        ]
      }
    ]
  },
  "es": {
    "title": "Preguntas frecuentes de OTZ: motor OpenTibia 8.60 en Go",
    "description": "Respuestas directas sobre cómo correr datapacks TFS 0.4 con OTZ en Linux, Windows, macOS y Docker, consumo de RAM, Global Save, AAC, --check y licencia.",
    "heading": "Preguntas frecuentes",
    "intro": "Respuestas directas y verificables sobre cómo ejecutar servidores OpenTibia 8.60 con OTZ, migrar desde TFS 0.4, medir rendimiento y operar en producción.",
    "items": [
      {
        "id": "what-is-otz",
        "question": "¿Qué es OTZ y por qué usarlo en un servidor OpenTibia 8.60?",
        "answer": [
          "OTZ es un motor OpenTibia 8.60 de código abierto escrito en Go que ejecuta datapacks, mapas, scripts Lua, bases SQL y sitios AAC existentes de TFS 0.4 (`r3749` a `r3973`). Se distribuye como un ejecutable único para Windows, Linux y macOS (además de imágenes Docker oficiales), con memoria gestionada y trabajo de red, cifrado y guardados fuera de la cola principal del juego.",
          "Con `1.499/1.500` piezas de compatibilidad TFS 0.4 verificadas (incluidas `399` APIs Lua), OTZ apunta a una operación diaria predecible, `/reload` seguro, transacciones SQL atómicas para la economía y validación previa en modo solo lectura. Consulta [Compatibilidad](/es/docs/compatibility/) o [Descargar OTZ](/es/download/)."
        ]
      },
      {
        "id": "run-tfs04-linux-docker",
        "question": "¿Puedo ejecutar un datapack de TFS 0.4 en Linux o Docker con OTZ?",
        "answer": [
          "Sí. OTZ ejecuta datapacks de TFS 0.4 (`r3749`, `r3777` de referencia, `r3884` y `r3973`) de forma nativa en Linux (`linux-amd64` y `linux-arm64`) y en imágenes Docker oficiales multiarquitectura (`ghcr.io/bitebait/otz`). Conservas tu mapa `.otbm`, ítems, monstruos, hechizos, NPCs y scripts Lua sin compilar librerías externas.",
          "Para una prueba local con Docker Compose en Linux, macOS o Windows, copia `.env.example` a `.env`, define `OTZ_DB_PASSWORD` (y ejecuta `chmod 600 .env` en Linux y macOS), y luego ejecuta `docker compose -f docker-compose.local.yml up -d --build` para levantar OTZ y MariaDB en `127.0.0.1:7171`. Consulta [Operación y Docker](/es/docs/operations/)."
        ]
      },
      {
        "id": "migrate-tfs04",
        "question": "¿Cómo migro un servidor TFS 0.4 existente a OTZ?",
        "answer": [
          "Haz siempre la migración primero en una copia de pruebas del datapack y la base de datos. Detén el servidor activo para sacar un respaldo limpio, copia `config.lua`, `data/`, `mods/` y la base a una carpeta aparte, valida con `./otz --check --config config.lua` e inicia en loopback (`127.0.0.1:7171`) para probar jugabilidad y AAC antes de cambiar a los jugadores.",
          "Mantén tu `encryptionType` actual durante la prueba y nunca importes `schemas/mysql.sql` ni `schemas/sqlite.sql` sobre una base que ya tenga jugadores. Sigue las listas de 5 pasos por sistema en [Migración desde TFS 0.4](/es/docs/migration/)."
        ]
      },
      {
        "id": "ram-and-global-save",
        "question": "¿Cuánta RAM consume OTZ y cuánto tarda el Global Save?",
        "answer": [
          "En mediciones reales con datapack `TFS 0.4 r3777` y `AUTO-GC` por defecto, OTZ consume entre `56,6` y `124,2 MiB` de RAM (RSS) con `300` bots simultáneos en una arena densa en bare-metal, manteniendo los ticks del juego en `p99,9 <= 2 ms` (menos del `4%` del presupuesto de `50 ms`) y pausas de memoria (`GC`) de `0,200 ms` por fase / `0,221 ms` por ciclo.",
          "En VM con un mapa grande estilo Global (`64,9 MiB` / `3,15M` tiles), OTZ arranca en `5,08 s`, opera en `1,36 GiB` de RAM y completa el Global Save de punta a punta en `5,18 ms` (incluido el commit SQL); con `5` casas pobladas y contenedores anidados, el Global Save toma `18,05 ms`. Sin `GOGC` ni `GOMEMLIMIT` definidos, OTZ ajusta el GC una vez al superar `768 MiB` de memoria viva. Consulta [Benchmarks](/es/compare/)."
        ]
      },
      {
        "id": "aac-and-databases",
        "question": "¿OTZ funciona con MyAAC, Znote AAC, Gesior2012, SQLite, MySQL y MariaDB?",
        "answer": [
          "Sí. OTZ trabaja con SQLite, MySQL y MariaDB manteniendo el modo SQL estricto activo, y comparte la base de datos con MyAAC + Gesior Shop, Znote AAC (`TFS_03`) y Gesior2012 (`r3703+`).",
          "MyAAC + Gesior Shop y Znote AAC están probados en registro, login, clasificaciones y bloqueos (además de la tienda en MyAAC); Gesior2012 está probado en login (requiere `accounts.email_new_time` entero y PHP `bcmath`). OTZ usa `statusTimeout = 5000` por defecto para listas de servidores y ofrece actualización opcional a contraseñas `bcrypt` al iniciar sesión. Consulta [Instalación](/es/docs/install/) y [Sitios de cuentas (AAC)](/es/docs/migration/#sitios-de-cuentas-aac)."
        ]
      },
      {
        "id": "single-binary-vs-go-build",
        "question": "¿Tengo que compilar OTZ o existe un ejecutable listo para usar?",
        "answer": [
          "Tienes ambas opciones. Los ejecutables únicos precompilados para Windows, Linux y macOS (con sumas `SHA256SUMS.txt`) y las imágenes Docker oficiales en GHCR funcionan directamente sin instalar librerías del sistema.",
          "Si personalizas el código fuente del servidor, compilar solo requiere la toolchain de Go indicada en `go.mod` y un único comando (`go build ./cmd/otz`, `./build.sh` o `.\\build.bat`), sin CMake ni dependencias de compilación externas. Consulta [Descargar OTZ](/es/download/) y [Compilar desde el código fuente](/es/docs/install/#compilar-desde-el-código-fuente)."
        ]
      },
      {
        "id": "check-and-fix-case",
        "question": "¿Qué hacen `--check` y `--fix-case` antes de abrir el servidor?",
        "answer": [
          "`--check` revisa en modo solo lectura `config.lua`, mapa, ítems, scripts Lua, tablas SQL y codificación de texto sin abrir puertos de red, indicando archivo y línea de cada problema y devolviendo código `0` si está limpio o `1` si encuentra errores.",
          "Al trasladar una carpeta de servidor desde Windows a un sistema de archivos Linux sensible a mayúsculas, `./otz --check --fix-case --config config.lua` muestra cada ajuste de nombre de archivo de forma interactiva para confirmar uno a uno. Si pruebas el paquete inicial desde cero, realiza primero el arranque en loopback para crear `config.lua` y SQLite antes de ejecutar `--check`. Consulta [Instalación](/es/docs/install/)."
        ]
      },
      {
        "id": "config-lua-features",
        "question": "¿Qué funciones 8.60 vienen listas en `config.lua` sin parchear el código?",
        "answer": [
          "Cast System (con límite de espectadores y bono de EXP opcional), Guild War y claves de texto UTF-8 en storage Lua (hasta `32` caracteres junto a claves numéricas) vienen activos de fábrica. Opciones como AutoLoot, Anti-Push (`antiPushDelay`), monstruos sobre fields, daño abreviado (`k`), límite de absorción, `PROXY protocol` y registro de scripts lentos (`slowScriptThresholdMs`) quedan apagadas hasta activarlas en `config.lua`.",
          "Las `318` claves canónicas de `config.lua` (`245` recargables con `/reload config` y `73` de reinicio) están documentadas en la [Referencia de config.lua](/es/docs/configuration/)."
        ]
      },
      {
        "id": "official-test-server",
        "question": "¿Hay un servidor OTZ en vivo donde pueda entrar a probar?",
        "answer": [
          "Sí. El servidor público oficial de pruebas está disponible en `https://test.otzengine.dev` (puertos `7171` y `7172`), alojado en Brasil. Es un servidor Baiak 8.60 no comercial mantenido por el proyecto OTZ para probar NPCs, quests, casas y Cast en vivo y reportar fallos.",
          "También puedes explorar o registrar servidores comunitarios en el [Directorio de servidores](/es/servers/) gratuito, cuyo único objetivo es ayudar al desarrollo animando a más personas a probar servidores reales y reportar problemas."
        ]
      },
      {
        "id": "license-and-development",
        "question": "¿Qué licencia usa OTZ y cómo puedo reportar problemas o contribuir?",
        "answer": [
          "OTZ es software libre de código abierto bajo licencia `GPL-3.0-or-later`, con todo el código fuente publicado en GitHub en `https://github.com/bitebait/otz`.",
          "El proyecto está en desarrollo activo con apoyo de IA, respaldado por pruebas automáticas (incluidas comprobaciones `-race` de Go) y pruebas reales con datapacks 8.60 y sitios AAC. Abre una Issue en GitHub para reportar fallos, participa en GitHub Discussions para dudas e ideas, o sigue [Seguridad](/es/docs/security/) para reportes privados de vulnerabilidades."
        ]
      }
    ]
  },
  "pt-br": {
    "title": "Perguntas frequentes do OTZ: engine OpenTibia 8.60 em Go",
    "description": "Respostas diretas sobre rodar datapacks TFS 0.4 no OTZ em Linux, Windows, macOS e Docker, consumo de RAM, Global Save, AACs, --check e licença.",
    "heading": "Perguntas frequentes",
    "intro": "Respostas diretas e verificáveis sobre rodar servidores OpenTibia 8.60 no OTZ, migrar do TFS 0.4, medir desempenho e operar em produção.",
    "items": [
      {
        "id": "what-is-otz",
        "question": "O que é o OTZ e por que usá-lo em um servidor OpenTibia 8.60?",
        "answer": [
          "O OTZ é uma engine OpenTibia 8.60 de código aberto escrita em Go que roda datapacks, mapas, scripts Lua, bancos SQL e sites AAC existentes do TFS 0.4 (`r3749` a `r3973`). Ele é distribuído em um executável único para Windows, Linux e macOS (além de imagens Docker oficiais), com memória gerenciada e processamento de rede, criptografia e saves fora da fila principal do jogo.",
          "Com `1.499/1.500` itens de compatibilidade TFS 0.4 validados (incluindo `399` APIs Lua), o OTZ foca em operação diária previsível, `/reload` mais seguro, transações SQL atômicas na economia e validação prévia somente leitura. Veja [Compatibilidade](/pt-br/docs/compatibility/) ou [Baixar o OTZ](/pt-br/download/)."
        ]
      },
      {
        "id": "run-tfs04-linux-docker",
        "question": "Consigo rodar um datapack TFS 0.4 no Linux ou no Docker com o OTZ?",
        "answer": [
          "Sim. O OTZ roda datapacks TFS 0.4 (`r3749`, `r3777` de referência, `r3884` e `r3973`) nativamente no Linux (`linux-amd64` e `linux-arm64`) e em imagens Docker oficiais multiarquitetura (`ghcr.io/bitebait/otz`). Você mantém seu mapa `.otbm`, itens, monstros, magias, NPCs e scripts Lua sem precisar instalar bibliotecas de compilação externas.",
          "Para subir o ambiente local com Docker Compose no Linux, macOS ou Windows, copie `.env.example` para `.env`, defina `OTZ_DB_PASSWORD` (e rode `chmod 600 .env` no Linux e no macOS) e execute `docker compose -f docker-compose.local.yml up -d --build` para iniciar OTZ e MariaDB em `127.0.0.1:7171`. Veja [Operação e Docker](/pt-br/docs/operations/)."
        ]
      },
      {
        "id": "migrate-tfs04",
        "question": "Como migrar um servidor TFS 0.4 existente para o OTZ?",
        "answer": [
          "Faça sempre a migração primeiro em uma cópia de teste do datapack e do banco de dados. Pare o servidor em produção para gerar um backup limpo, copie `config.lua`, `data/`, `mods/` e o banco para uma pasta separada, valide com `./otz --check --config config.lua` e suba em loopback (`127.0.0.1:7171`) para testar o jogo e o AAC antes de virar a chave.",
          "Mantenha seu `encryptionType` atual durante a validação e nunca importe `schemas/mysql.sql` ou `schemas/sqlite.sql` em um banco que já tem jogadores. Siga o passo a passo de 5 etapas por sistema em [Migração do TFS 0.4](/pt-br/docs/migration/)."
        ]
      },
      {
        "id": "ram-and-global-save",
        "question": "Quanta RAM o OTZ consome e quanto tempo leva o Global Save?",
        "answer": [
          "Em medições reais no datapack `TFS 0.4 r3777` com `AUTO-GC` padrão, o OTZ consome de `56,6` a `124,2 MiB` de RAM (RSS) com `300` bots simultâneos numa arena densa em bare-metal, mantendo os ticks do jogo em `p99,9 <= 2 ms` (abaixo de `4%` do orçamento de `50 ms`) e pausas de memória (`GC`) de `0,200 ms` por fase / `0,221 ms` por ciclo.",
          "Em VM com um mapa grande estilo Global (`64,9 MiB` / `3,15M` tiles), o OTZ sobe em `5,08 s`, roda em `1,36 GiB` de RAM e conclui o Global Save de ponta a ponta em `5,18 ms` (incluindo o commit SQL); com `5` casas populadas e containers aninhados, o Global Save leva `18,05 ms`. Sem `GOGC` ou `GOMEMLIMIT` definidos, o OTZ ajusta o GC uma vez acima de `768 MiB` de memória ativa. Veja [Benchmarks](/pt-br/compare/)."
        ]
      },
      {
        "id": "aac-and-databases",
        "question": "O OTZ funciona com MyAAC, Znote AAC, Gesior2012, SQLite, MySQL e MariaDB?",
        "answer": [
          "Sim. O OTZ funciona com SQLite, MySQL e MariaDB sem precisar desligar o modo SQL estrito, compartilhando o banco de dados com MyAAC + Gesior Shop, Znote AAC (`TFS_03`) e Gesior2012 (`r3703+`).",
          "MyAAC + Gesior Shop e Znote AAC são testados em cadastro, login, rankings e bans (além da loja no MyAAC); o Gesior2012 é testado em login (exige `accounts.email_new_time` inteiro e PHP `bcmath`). O OTZ usa `statusTimeout = 5000` por padrão para listas de servidores e oferece upgrade opcional de senhas para `bcrypt` no login. Veja [Instalação](/pt-br/docs/install/) e [Sites de contas (AAC)](/pt-br/docs/migration/#sites-de-contas-aac)."
        ]
      },
      {
        "id": "single-binary-vs-go-build",
        "question": "Preciso compilar o OTZ ou existe um executável pronto para rodar?",
        "answer": [
          "As duas opções estão disponíveis. Executáveis únicos prontos para Windows, Linux e macOS (com arquivo de verificação `SHA256SUMS.txt`) e imagens Docker oficiais no GHCR rodam direto, sem caçar bibliotecas do sistema.",
          "Se você quiser customizar a source do servidor, compilar exige apenas o Go indicado no `go.mod` e um único comando (`go build ./cmd/otz`, `./build.sh` ou `.\\build.bat`), sem CMake nem dependências soltas. Veja [Baixar o OTZ](/pt-br/download/) e [Compilar a partir do código-fonte](/pt-br/docs/install/#compilar-a-partir-do-código-fonte)."
        ]
      },
      {
        "id": "check-and-fix-case",
        "question": "Para que servem `--check` e `--fix-case` antes de abrir o servidor?",
        "answer": [
          "`--check` faz uma verificação somente leitura de `config.lua`, mapa, itens, scripts Lua, tabelas SQL e codificação de texto sem abrir portas de rede, indicando arquivo e linha de cada erro e retornando saída `0` sem erros ou `1` quando encontra pendências.",
          "Ao levar uma pasta de servidor do Windows para um sistema de arquivos Linux sensível a maiúsculas e minúsculas, `./otz --check --fix-case --config config.lua` mostra cada ajuste de nome de arquivo interativamente para confirmar um a um. Em um teste novo com o pacote inicial, rode primeiro o boot em loopback para criar `config.lua` e o banco SQLite antes de rodar `--check`. Veja [Instalação](/pt-br/docs/install/)."
        ]
      },
      {
        "id": "config-lua-features",
        "question": "Quais recursos 8.60 já vêm prontos no `config.lua` sem alterar a source?",
        "answer": [
          "Cast System (com limite de espectadores e bônus de EXP opcional), Guild War e chaves de texto UTF-8 no storage Lua (até `32` caracteres junto às chaves numéricas) funcionam direto. Opções extras como AutoLoot, Anti-Push (`antiPushDelay`), monstros andando sobre fields, dano abreviado (`k`), teto de absorção, `PROXY protocol` e log de scripts lentos (`slowScriptThresholdMs`) ficam desligadas até você ativá-las no `config.lua`.",
          "Todas as `318` chaves canônicas do `config.lua` (`245` recarregáveis por `/reload config` e `73` que exigem reinício) estão documentadas na [Referência do config.lua](/pt-br/docs/configuration/)."
        ]
      },
      {
        "id": "official-test-server",
        "question": "Existe um servidor OTZ online para entrar e testar o jogo?",
        "answer": [
          "Sim. O servidor público oficial de testes fica em `https://test.otzengine.dev` (portas `7171` e `7172`), hospedado no Brasil. É um servidor Baiak 8.60 não comercial mantido pelo projeto OTZ para testar NPCs, quests, casas e Cast ao vivo e relatar problemas.",
          "Você também pode conferir ou cadastrar servidores comunitários no [Diretório de servidores](/pt-br/servers/) gratuito, cujo único objetivo é ajudar no desenvolvimento incentivando mais pessoas a testarem servidores reais e reportarem bugs."
        ]
      },
      {
        "id": "license-and-development",
        "question": "Qual licença o OTZ usa e como posso relatar problemas ou contribuir?",
        "answer": [
          "O OTZ é software livre de código aberto licenciado sob `GPL-3.0-or-later`, com todo o código-fonte publicado no GitHub em `https://github.com/bitebait/otz`.",
          "O projeto está em desenvolvimento ativo com apoio de IA, validado por testes automatizados (incluindo checagens `-race` do Go) e testes reais com datapacks 8.60 e sites AAC. Abra uma Issue no GitHub para relatar bugs, participe das GitHub Discussions para dúvidas e sugestões ou consulte [Segurança](/pt-br/docs/security/) para relatos privados de vulnerabilidades."
        ]
      }
    ]
  }
};

