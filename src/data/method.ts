import type { Locale } from '../config.ts';
import { releaseTag } from '../lib/release.ts';

export type MethodBlock = { kind: 'p' | 'ul' | 'ol'; text: string; items: string[] };
export type MethodSection = { title: string; blocks: MethodBlock[] };
export type MethodCopy = { heading: string; lead: string; sections: MethodSection[]; guide: string };

const raw: Record<Locale, MethodCopy> = {
  "en": {
    "heading": "Reproducible benchmark method",
    "lead": "Every OTZ `{releaseTag}` benchmark reports absolute measurements taken with default `AUTO-GC` on the same `TFS 0.4 r3777` datapack (`375` monsters, `130` spells and `25` NPCs), measured against the `50 ms` OpenTibia `8.60` game tick budget and grouped strictly by test environment (`Bare-metal` or `VM`).",
    "sections": [
      {
        "title": "Environments: `Bare-metal` vs `VM`",
        "blocks": [
          {
            "kind": "ul",
            "text": "",
            "items": [
              "**Bare-metal:** Linux host (AMD Ryzen 9 7940HS, `4` physical cores allocated to OTZ and `3` to MariaDB), default `AUTO-GC`, reported as the median of `3` runs. Game tick percentiles (`p99.9`) under high bot concurrency and Go memory pauses (`GC`) are published only from bare-metal because virtual machines introduce hypervisor clock jitter that distorts sub-millisecond pause readings (`0.200 ms` per phase / `0.221 ms` per cycle at `300` bots).",
              "**VM:** Linux virtual machine paired with MariaDB, default `AUTO-GC`, `1` run per scenario. Used to measure large-map startup, steady-state RAM footprint and end-to-end Global Save persistence including the SQL commit."
            ]
          }
        ]
      },
      {
        "title": "Shared datapack and the `50 ms` tick ruler",
        "blocks": [
          {
            "kind": "p",
            "text": "All three scenarios load the same `TFS 0.4 r3777` catalog (`375` monsters, `130` spells and `25` NPCs). Only the map and active workload change between runs so concurrent player traffic, map footprint and house persistence are isolated and easy to compare with your own server. OpenTibia `8.60` processes one game tick every `50 ms`; keeping tick duration and save work well under `50 ms` leaves clear headroom without visible hitches.",
            "items": []
          }
        ]
      },
      {
        "title": "Summary of the 3 measured scenarios",
        "blocks": [
          {
            "kind": "ol",
            "text": "",
            "items": [
              "**Arena with `300` concurrent bots (`Bare-metal`):** `3` floors of `14x10` tiles running movement, public/channel/private chat, party, Depot, containers, item drops and reconnects. Result: `300` bots (`0` losses, `0` errors), ticks `p99.9 <= 2 ms`, GC pauses `0.200 ms` per phase / `0.221 ms` per cycle, RSS `56.6 -> 124.2 MiB`, boot `1.02 s`, CPU `32.3%` of `1` core. This is a measured load point, not a player ceiling.",
              "**Large Global-style map (`VM`):** `64.9 MiB` `.otbm` map with `3,145,728` tiles (`3.15M` tiles) filled with ground and items. Result: boot `5.08 s`, RSS `1.32 GiB` (`1353 MiB`) after boot, `1.36 GiB` (`1395 MiB`) in operation, peak `1.38 GiB` (`1416 MiB`), end-to-end Global Save `5.18 ms` (with SQL commit), ticks `p99.9 <= 0.5 ms`, CPU `1.33%`.",
              "**Houses and nested containers (`VM`):** `5` populated houses (`9` tiles each, owners, access lists and nested backpacks with items and coins). Result: end-to-end Global Save `18.05 ms` (with SQL commit), RSS `52.6 -> 69.9 MiB`, boot `1.04 s`, ticks `p99.9 <= 0.5 ms`, CPU `1.07%`."
            ]
          },
          {
            "kind": "p",
            "text": "**Scope note on character counts:** The `2` characters in Scenario 2 (verifying login and integrity at the edge of the map) and the `5` house owners in Scenario 3 (verifying house persistence before and after a restart) are persistence verification fixtures. They are **not** player caps or concurrency limits.",
            "items": []
          }
        ]
      },
      {
        "title": "How to reproduce locally",
        "blocks": [
          {
            "kind": "p",
            "text": "Custom maps, Lua scripts and host hardware vary widely, so measure your own datapack directly on an idle machine:",
            "items": []
          },
          {
            "kind": "ol",
            "text": "",
            "items": [
              "**Engine microbenchmarks:** from the repository root, run `make bench > before.txt` and `make bench > after.txt` with the same Go toolchain and settings, then compare with `benchstat before.txt after.txt`.",
              "**End-to-end server metrics on your datapack:** start a staging copy of your server on loopback with `metricsListen = \"127.0.0.1:9090\"` in `config.lua` and scrape `http://127.0.0.1:9090/metrics` for memory (`tfs_go_memory_managed_bytes`, `tfs_go_gc_heap_live_bytes`), memory pauses (`tfs_go_gc_pause_seconds`), world saves (`tfs_world_save_total`) and dispatch percentiles (`tfs_dispatch_task_duration_seconds_bucket`).",
              "**Record the environment:** always note the OTZ release, datapack, database engine, host type (`Bare-metal` or `VM`), CPU and workload alongside your results."
            ]
          }
        ]
      }
    ],
    "guide": "Full instructions: [Local benchmarks guide](/en/docs/contributing/#local-benchmarks)."
  },
  "es": {
    "heading": "Método reproducible de benchmarks",
    "lead": "Cada benchmark de OTZ `{releaseTag}` presenta mediciones absolutas obtenidas con `AUTO-GC` por defecto sobre el mismo datapack `TFS 0.4 r3777` (`375` monstruos, `130` hechizos y `25` NPCs), evaluadas frente al presupuesto de `50 ms` del tick OpenTibia `8.60` y agrupadas de forma estricta por entorno de prueba (`Bare-metal` o `VM`).",
    "sections": [
      {
        "title": "Entornos: `Bare-metal` frente a `VM`",
        "blocks": [
          {
            "kind": "ul",
            "text": "",
            "items": [
              "**Bare-metal:** equipo Linux físico (AMD Ryzen 9 7940HS, `4` núcleos físicos asignados a OTZ y `3` a MariaDB), `AUTO-GC` por defecto, expresado como la mediana de `3` ejecuciones. Los percentiles de tick del juego (`p99,9`) con alta carga de bots y las pausas de memoria (`GC`) de Go se publican solo en bare-metal, porque las máquinas virtuales introducen ruido de reloj del hipervisor que altera lecturas por debajo del milisegundo (`0,200 ms` por fase / `0,221 ms` por ciclo con `300` bots).",
              "**VM:** máquina virtual Linux con MariaDB, `AUTO-GC` por defecto, `1` ejecución por escenario. Se utiliza para medir el arranque de mapa grande, el consumo sostenido de RAM y el Global Save de punta a punta incluido el commit SQL."
            ]
          }
        ]
      },
      {
        "title": "Datapack compartido y la regla de los `50 ms`",
        "blocks": [
          {
            "kind": "p",
            "text": "Los tres escenarios cargan exactamente el mismo catálogo `TFS 0.4 r3777` (`375` monstruos, `130` hechizos y `25` NPCs). Solo cambian el mapa y la carga activa para aislar el tráfico simultáneo de jugadores, el tamaño del mapa y la persistencia de casas. OpenTibia `8.60` procesa un tick cada `50 ms`; mantener los ticks y los guardados bien por debajo de `50 ms` deja margen real sin tirones visibles.",
            "items": []
          }
        ]
      },
      {
        "title": "Resumen de los 3 escenarios medidos",
        "blocks": [
          {
            "kind": "ol",
            "text": "",
            "items": [
              "**Arena con `300` bots simultáneos (`Bare-metal`):** `3` pisos de `14x10` tiles con movimiento, chat público, de canal y privado, party, Depot, contenedores, drops y reconexiones. Resultado: `300` bots (`0` pérdidas, `0` errores), ticks `p99,9 <= 2 ms`, pausas de memoria (`GC`) `0,200 ms` por fase / `0,221 ms` por ciclo, RSS `56,6 -> 124,2 MiB`, arranque `1,02 s`, CPU `32,3%` de `1` núcleo. Es un punto de carga medido, no un tope de jugadores.",
              "**Mapa grande estilo Global (`VM`):** mapa `.otbm` de `64,9 MiB` con `3.145.728` tiles (`3,15M` tiles) rellenos con suelo e ítems. Resultado: arranque `5,08 s`, RSS `1,32 GiB` (`1353 MiB`) tras el arranque, `1,36 GiB` (`1395 MiB`) en operación, pico `1,38 GiB` (`1416 MiB`), Global Save de punta a punta `5,18 ms` (con commit SQL), ticks `p99,9 <= 0,5 ms`, CPU `1,33%`.",
              "**Casas y contenedores anidados (`VM`):** `5` casas pobladas (`9` tiles cada una, dueños, listas de acceso y mochilas anidadas con ítems y monedas). Resultado: Global Save de punta a punta `18,05 ms` (con commit SQL), RSS `52,6 -> 69,9 MiB`, arranque `1,04 s`, ticks `p99,9 <= 0,5 ms`, CPU `1,07%`."
            ]
          },
          {
            "kind": "p",
            "text": "**Nota de alcance sobre los personajes de prueba:** Los `2` personajes del Escenario 2 (que verifican login e integridad en el extremo del mapa) y los `5` dueños de casas del Escenario 3 (que verifican la persistencia antes y después del reinicio) son pruebas funcionales de persistencia. **No** son topes de jugadores ni límites de concurrencia.",
            "items": []
          }
        ]
      },
      {
        "title": "Cómo reproducir en local",
        "blocks": [
          {
            "kind": "p",
            "text": "Cada mapa, script Lua y servidor físico se comporta distinto, así que conviene medir tu propio datapack en una máquina libre:",
            "items": []
          },
          {
            "kind": "ol",
            "text": "",
            "items": [
              "**Microbenchmarks del motor:** desde la raíz del repositorio, ejecuta `make bench > before.txt` y `make bench > after.txt` con la misma toolchain de Go y la misma configuración, y compáralos con `benchstat before.txt after.txt`.",
              "**Métricas de extremo a extremo con tu datapack:** inicia una copia de pruebas de tu servidor en loopback con `metricsListen = \"127.0.0.1:9090\"` en `config.lua` y consulta `http://127.0.0.1:9090/metrics` para observar memoria (`tfs_go_memory_managed_bytes`, `tfs_go_gc_heap_live_bytes`), pausas de memoria (`tfs_go_gc_pause_seconds`), guardados del mundo (`tfs_world_save_total`) y percentiles de despacho (`tfs_dispatch_task_duration_seconds_bucket`).",
              "**Registrar el entorno:** anota siempre la versión de OTZ, datapack, motor de base de datos, tipo de entorno (`Bare-metal` o `VM`), CPU y carga junto con los resultados."
            ]
          }
        ]
      }
    ],
    "guide": "Guía completa: [Benchmarks locales](/es/docs/contributing/#local-benchmarks)."
  },
  "pt-br": {
    "heading": "Método reproduzível de benchmarks",
    "lead": "Cada benchmark do OTZ `{releaseTag}` traz medições absolutas feitas com `AUTO-GC` padrão sobre o mesmo datapack `TFS 0.4 r3777` (`375` monstros, `130` magias e `25` NPCs), avaliadas frente ao orçamento de `50 ms` do tick OpenTibia `8.60` e agrupadas de forma estrita por ambiente de teste (`Bare-metal` ou `VM`).",
    "sections": [
      {
        "title": "Ambientes: `Bare-metal` e `VM`",
        "blocks": [
          {
            "kind": "ul",
            "text": "",
            "items": [
              "**Bare-metal:** máquina Linux física (AMD Ryzen 9 7940HS, `4` núcleos físicos dedicados ao OTZ e `3` ao MariaDB), `AUTO-GC` padrão, reportado como a mediana de `3` execuções. Os percentis de tick do jogo (`p99,9`) sob alta carga de bots e as pausas de memória (`GC`) do Go são publicados apenas em bare-metal porque máquinas virtuais adicionam ruído de relógio do hipervisor, distorcendo leituras abaixo de 1 milissegundo (`0,200 ms` por fase / `0,221 ms` por ciclo com `300` bots).",
              "**VM:** máquina virtual Linux com MariaDB, `AUTO-GC` padrão, `1` execução por cenário. Usada para medir tempo de boot em mapa grande, consumo de RAM em operação e Global Save de ponta a ponta incluindo o commit SQL."
            ]
          }
        ]
      },
      {
        "title": "Datapack compartilhado e a régua dos `50 ms`",
        "blocks": [
          {
            "kind": "p",
            "text": "Os três cenários carregam exatamente o mesmo catálogo `TFS 0.4 r3777` (`375` monstros, `130` magias e `25` NPCs). Apenas o mapa e a carga ativa mudam entre os cenários para separar o tráfego simultâneo de jogadores, o peso do mapa e a persistência de casas. O OpenTibia `8.60` processa 1 tick a cada `50 ms`; manter ticks e saves bem abaixo de `50 ms` garante folga real sem engasgos visíveis.",
            "items": []
          }
        ]
      },
      {
        "title": "Resumo dos 3 cenários medidos",
        "blocks": [
          {
            "kind": "ol",
            "text": "",
            "items": [
              "**Arena com `300` bots simultâneos (`Bare-metal`):** `3` andares de `14x10` tiles com movimento, chat público, de canal e privado, party, Depot, containers, drop de itens e reconexões. Resultado: `300` bots (`0` perdas, `0` erros), ticks `p99,9 <= 2 ms`, pausas de memória (`GC`) `0,200 ms` por fase / `0,221 ms` por ciclo, RSS `56,6 -> 124,2 MiB`, boot `1,02 s`, CPU `32,3%` de `1` núcleo. Ponto de carga medido, não é teto de jogadores.",
              "**Mapa grande estilo Global (`VM`):** mapa `.otbm` de `64,9 MiB` com `3.145.728` tiles (`3,15M` tiles) preenchidos com chão e itens. Resultado: boot `5,08 s`, RSS `1,32 GiB` (`1353 MiB`) após o boot, `1,36 GiB` (`1395 MiB`) em operação, pico `1,38 GiB` (`1416 MiB`), Global Save de ponta a ponta `5,18 ms` (com commit SQL), ticks `p99,9 <= 0,5 ms`, CPU `1,33%`.",
              "**Casas e containers aninhados (`VM`):** `5` casas populadas (`9` tiles cada, donos, listas de acesso e mochilas aninhadas com itens e moedas). Resultado: Global Save de ponta a ponta `18,05 ms` (com commit SQL), RSS `52,6 -> 69,9 MiB`, boot `1,04 s`, ticks `p99,9 <= 0,5 ms`, CPU `1,07%`."
            ]
          },
          {
            "kind": "p",
            "text": "**Nota de escopo sobre os personagens de teste:** Os `2` personagens do Cenário 2 (que conferem login e integridade no extremo do mapa) e os `5` donos de casas do Cenário 3 (que conferem a persistência antes e depois do reinício) são checagens funcionais de persistência. Eles **não** são teto de jogadores nem limite de concorrência.",
            "items": []
          }
        ]
      },
      {
        "title": "Como reproduzir localmente",
        "blocks": [
          {
            "kind": "p",
            "text": "Mapas customizados, scripts Lua e hardware variam bastante, por isso vale medir seu próprio datapack em uma máquina ociosa:",
            "items": []
          },
          {
            "kind": "ol",
            "text": "",
            "items": [
              "**Microbenchmarks da engine:** na raiz do repositório, execute `make bench > before.txt` e `make bench > after.txt` com a mesma toolchain do Go e as mesmas opções, e compare com `benchstat before.txt after.txt`.",
              "**Métricas ponta a ponta no seu datapack:** inicie uma cópia de teste do servidor em loopback com `metricsListen = \"127.0.0.1:9090\"` no `config.lua` e colete `http://127.0.0.1:9090/metrics` para acompanhar memória (`tfs_go_memory_managed_bytes`, `tfs_go_gc_heap_live_bytes`), pausas de memória (`tfs_go_gc_pause_seconds`), saves do mundo (`tfs_world_save_total`) e percentis de despacho (`tfs_dispatch_task_duration_seconds_bucket`).",
              "**Registrar o ambiente:** anote sempre a versão do OTZ, datapack, banco de dados, tipo de ambiente (`Bare-metal` ou `VM`), CPU e carga junto aos seus resultados."
            ]
          }
        ]
      }
    ],
    "guide": "Guia completo: [Benchmarks locais](/pt-br/docs/contributing/#local-benchmarks)."
  }
};

function withRelease<T>(value: T): T {
  if (typeof value === 'string') return value.replaceAll('{releaseTag}', releaseTag) as T;
  if (Array.isArray(value)) return value.map((item) => withRelease(item)) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, withRelease(item)])) as T;
  }
  return value;
}

export const reproducibleMethod: Record<Locale, MethodCopy> = {
  en: withRelease(raw.en),
  es: withRelease(raw.es),
  'pt-br': withRelease(raw['pt-br']),
};

