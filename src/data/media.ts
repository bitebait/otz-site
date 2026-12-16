import { readdirSync } from 'node:fs';
import type { Locale } from '../config';
import { ui } from './ui';

const available = readdirSync('public/media/');
type Localized = Record<Locale, string>;

interface ImageMedia {
  width: number;
  height: number;
  label: Localized;
  alt?: Localized;
  version?: string;
  date?: string;
}
interface ScreenshotMedia extends ImageMedia {
  kind: 'screenshots';
  src: string;
  srcset?: string;
  full?: string;
}
interface DiagramMedia extends ImageMedia {
  kind: 'diagrams';
  srcDark: string;
  srcLight: string;
  mobileDark?: string;
  mobileLight?: string;
  mobileWidth?: number;
  mobileHeight?: number;
  sources?: Partial<Record<Locale, { srcDark: string; srcLight: string }>>;
}
interface VideoMedia {
  kind: 'videos';
  mp4: string;
  webm: string;
  poster: string;
  tracks: Record<Locale, string>;
  width: number;
  height: number;
  label: Localized;
  transcript: Localized;
  version?: string;
  previewRelease?: string;
  date: string;
  duration: string;
  size: string;
}
export type Media = ScreenshotMedia | DiagramMedia | VideoMedia;

export const cliVersion = '0.2.0';
export const cli: Media = {
  kind: 'screenshots', src: '/media/S1-cli-r1.webp',
  srcset: '/media/S1-cli-r1.webp 960w, /media/S1-cli-large-r1.webp 1200w',
  full: '/media/otz-cli-r1.png', width: 960, height: 548, version: 'v0.1.0',
  label: { en: ui.en.cli, es: ui.es.cli, 'pt-br': ui['pt-br'].cli },
};

export const diagrams = {
  architecture: {
    kind: 'diagrams', width: 960, height: 440,
    srcDark: '/media/D1-arquitetura-dark-r3.svg', srcLight: '/media/D1-arquitetura-light-r3.svg',
    mobileDark: '/media/D1-arquitetura-mobile-dark-r4.svg', mobileLight: '/media/D1-arquitetura-mobile-light-r4.svg',
    mobileWidth: 420, mobileHeight: 680,
    alt: {
      en: 'Diagram: an 8.60 client connects to the OTZ Login (7171) and Game (7172) services; OTZ uses Lua scripts, data/ and mods/, and a SQLite, MySQL or MariaDB database. /healthz and /metrics are opt-in and on loopback.',
      es: 'Diagrama: un cliente 8.60 se conecta a los servicios Login (7171) y Game (7172) de OTZ; OTZ usa scripts Lua, data/ y mods/, y una base SQLite, MySQL o MariaDB. /healthz y /metrics son opcionales y solo en loopback.',
      'pt-br': 'Diagrama: um cliente 8.60 conecta aos serviços Login (7171) e Game (7172) do OTZ; o OTZ usa scripts Lua, data/ e mods/, e um banco SQLite, MySQL ou MariaDB. /healthz e /metrics são opcionais e só em loopback.',
    },
    label: {
      en: 'OTZ architecture. Metrics and health endpoints are off by default.',
      es: 'Arquitectura de OTZ. Los endpoints de métricas y salud están desactivados por defecto.',
      'pt-br': 'Arquitetura do OTZ. Os endpoints de métricas e saúde vêm desligados por padrão.',
    },
  },
  compatibilityGrade: {
    kind: 'diagrams', width: 960, height: 428,
    srcDark: '/media/D2-compat-grade-dark-r3.svg', srcLight: '/media/D2-compat-grade-light-r3.svg',
    alt: {
      en: 'Grid of four tested TFS 0.4 revisions (r3749, r3777, r3884, r3973) against SQLite, MySQL and MariaDB. A dash means not listed as tested. Full OTX2 datapack compatibility is not validated yet.',
      es: 'Cuadrícula de cuatro revisiones probadas de TFS 0.4 (r3749, r3777, r3884, r3973) frente a SQLite, MySQL y MariaDB. Un guion significa que no figura como probado. La compatibilidad completa con datapacks OTX2 aún no está validada.',
      'pt-br': 'Grade de quatro revisões testadas do TFS 0.4 (r3749, r3777, r3884, r3973) contra SQLite, MySQL e MariaDB. Traço significa que não consta como testado. A compatibilidade completa com datapacks OTX2 ainda não foi validada.',
    },
    label: {
      en: 'Four tested TFS 0.4 revisions. Combinations not tested are marked with a dash.',
      es: 'Cuatro revisiones probadas de TFS 0.4. Las combinaciones sin probar llevan un guion.',
      'pt-br': 'Quatro revisões testadas do TFS 0.4. Combinações não testadas aparecem com traço.',
    },
  },
  compatibility: {
    kind: 'diagrams', width: 960, height: 898,
    srcDark: '/media/D2-compat-dark-r3.svg', srcLight: '/media/D2-compat-light-r3.svg',
    alt: {
      en: 'Table-style diagram: four tested TFS 0.4 revisions (r3749, r3777, r3884, r3973) against SQLite, MySQL and MariaDB, then MyAAC, Gesior2012 and Znote AAC test coverage. Full OTX2 datapack compatibility is not validated yet.',
      es: 'Diagrama en forma de tabla: cuatro revisiones probadas de TFS 0.4 (r3749, r3777, r3884, r3973) frente a SQLite, MySQL y MariaDB, y la cobertura de pruebas con MyAAC, Gesior2012 y Znote AAC. La compatibilidad completa con datapacks OTX2 aún no está validada.',
      'pt-br': 'Diagrama em formato de tabela: quatro revisões testadas do TFS 0.4 (r3749, r3777, r3884, r3973) contra SQLite, MySQL e MariaDB, e a cobertura de testes com MyAAC, Gesior2012 e Znote AAC. A compatibilidade completa com datapacks OTX2 ainda não foi validada.',
    },
    label: {
      en: 'Tested combinations. A dash means not listed as tested.',
      es: 'Combinaciones probadas. Un guion significa que no figura como probado.',
      'pt-br': 'Combinações testadas. Traço significa que não consta como testado.',
    },
  },
  docker: {
    kind: 'diagrams', width: 960, height: 616,
    srcDark: '/media/D3-docker-dark-r3.svg', srcLight: '/media/D3-docker-light-r3.svg',
    alt: {
      en: 'Diagram in three bands. Top: local test with docker compose -f docker-compose.local.yml on 127.0.0.1, not production. Middle: remote host with the Compose from the Operations guide, built from the source code with docker compose up -d --build; only ports 7171 and 7172 are published, MariaDB stays on an internal network. Bottom: official image ghcr.io/bitebait/otz:v0.2.0.',
      es: 'Diagrama en tres franjas. Arriba: prueba local con docker compose -f docker-compose.local.yml en 127.0.0.1, no es producción. Centro: servidor remoto con el Compose de la guía de Operación, construido desde el código fuente con docker compose up -d --build; solo se publican los puertos 7171 y 7172 y MariaDB queda en una red interna. Abajo: imagen oficial ghcr.io/bitebait/otz:v0.2.0.',
      'pt-br': 'Diagrama em três faixas. Em cima: teste local com docker compose -f docker-compose.local.yml em 127.0.0.1, não é produção. No meio: servidor remoto com o Compose do guia de Operação, construído a partir do código-fonte com docker compose up -d --build; só as portas 7171 e 7172 são publicadas e o MariaDB fica numa rede interna. Embaixo: imagem oficial ghcr.io/bitebait/otz:v0.2.0.',
    },
    label: {
      en: 'Local test on 127.0.0.1 only. On a remote host, publish only login and game ports; official multi-arch images are available at ghcr.io/bitebait/otz.',
      es: 'Prueba local solo en 127.0.0.1. En un servidor remoto, publica solo los puertos de login y juego; las imágenes oficiales multiarquitectura están en ghcr.io/bitebait/otz.',
      'pt-br': 'Teste local só em 127.0.0.1. Em um servidor remoto, publique só as portas de login e jogo; as imagens oficiais multiarquitetura estão em ghcr.io/bitebait/otz.',
    },
  },
  benchmarkMethod: {
    kind: 'diagrams', width: 960, height: 522,
    srcDark: '/media/D4-metodo-v020-dark-r2.svg', srcLight: '/media/D4-metodo-v020-light-r2.svg',
    sources: {
      es: { srcDark: '/media/D4-metodo-v020-es-dark-r2.svg', srcLight: '/media/D4-metodo-v020-es-light-r2.svg' },
      'pt-br': { srcDark: '/media/D4-metodo-v020-pt-br-dark-r2.svg', srcLight: '/media/D4-metodo-v020-pt-br-light-r2.svg' },
    },
    alt: {
      en: 'Diagram of the OTZ v0.2.0 benchmark setup in three bands. Top: test environment labeled per scenario (Bare-metal or VM), MariaDB and default AUTO-GC. Middle: steady load. Bottom: absolute OTZ v0.2.0 numbers, with bare-metal showing the median of 3 runs and VM showing 1 run per persistence scenario.',
      es: 'Diagrama del método de pruebas de OTZ v0.2.0 en tres franjas. Arriba: entorno rotulado por escenario (Bare-metal o VM), MariaDB y AUTO-GC por defecto. Centro: carga continua. Abajo: resultados absolutos de OTZ v0.2.0, con bare-metal en mediana de 3 ejecuciones y VM en 1 ejecución por escenario.',
      'pt-br': 'Diagrama do método de testes do OTZ v0.2.0 em três faixas. Em cima: ambiente rotulado por cenário (Bare-metal ou VM), MariaDB e AUTO-GC padrão. No meio: carga contínua. Embaixo: números absolutos do OTZ v0.2.0, com bare-metal na mediana de 3 execuções e VM em 1 execução por cenário.',
    },
    label: {
      en: 'OTZ v0.2.0 benchmark flow: labeled host per scenario, steady load and absolute numbers.',
      es: 'Flujo de pruebas de OTZ v0.2.0: host rotulado por escenario, carga continua y números absolutos.',
      'pt-br': 'Fluxo de testes do OTZ v0.2.0: ambiente rotulado por cenário, carga contínua e números absolutos.',
    },
  },
  migration: {
    kind: 'diagrams', width: 960, height: 544,
    srcDark: '/media/D5-migracao-copia-dark-r3.svg', srcLight: '/media/D5-migracao-copia-light-r3.svg',
    alt: {
      en: 'Four steps to migrate a TFS 0.4 server on a copy: copy the database, config.lua, data/ and mods/; run ./otz --check (read-only); start with ./otz --config config.lua and test; then decide the switch with a fresh backup and a new check.',
      es: 'Cuatro pasos para migrar un servidor TFS 0.4 sobre una copia: copiar la base, config.lua, data/ y mods/; ejecutar ./otz --check (solo lectura); iniciar con ./otz --config config.lua y probar; luego decidir el cambio con una copia de seguridad nueva y otra verificación.',
      'pt-br': 'Quatro passos para migrar um servidor TFS 0.4 em uma cópia: copiar o banco, config.lua, data/ e mods/; rodar ./otz --check (somente leitura); iniciar com ./otz --config config.lua e testar; depois decidir a troca com um backup novo e uma nova verificação.',
    },
    label: {
      en: 'Migrate on a copy first. --check queries the database read-only.',
      es: 'Migra primero sobre una copia. --check consulta la base de datos en solo lectura.',
      'pt-br': 'Migre primeiro numa cópia. O --check consulta o banco em modo somente leitura.',
    },
  },
} satisfies Record<string, DiagramMedia>;

export const docsDiagrams: Partial<Record<string, { item: DiagramMedia; afterHeading?: string }>> = {
  docs: { item: diagrams.architecture },
  'docs/migration': { item: diagrams.migration },
  'docs/operations': { item: diagrams.docker, afterHeading: 'docker-compose-vps' },
};

const checkVideo: VideoMedia = {
  kind: 'videos',
  mp4: '/media/V1-check-r1.mp4',
  webm: '/media/V1-check-r1.webm',
  poster: '/media/V1-check-poster-r2.webp',
  tracks: {
    en: '/media/V1-check-r1.en.vtt',
    es: '/media/V1-check-r1.es.vtt',
    'pt-br': '/media/V1-check-r1.pt-br.vtt',
  },
  width: 1280, height: 720, version: 'v0.2.0', date: '2026-12-12', duration: '12 s', size: '109 KiB', previewRelease: 'v0.2.0',
  label: {
    en: 'Check a datapack before boot with --check',
    es: 'Revisa un datapack antes de iniciar con --check',
    'pt-br': 'Valide o datapack antes de ligar com --check',
  },
  transcript: {
    en: 'We run ./otz --check on a copy of the datapack with a deliberately broken XML tag. OTZ reports a warning at data/items/items.xml, line 28, and warns that it used the OTB catalog without the item XML or randomization. The summary reports 0 errors and 2 warnings.',
    es: 'Ejecutamos ./otz --check en una copia del datapack con una etiqueta XML incorrecta a propósito. OTZ muestra un aviso en data/items/items.xml, línea 28, y otro porque usó el catálogo OTB sin el XML de objetos ni la aleatorización. El resumen indica 0 errores y 2 avisos.',
    'pt-br': 'Rodamos ./otz --check numa cópia do datapack com uma tag XML alterada de propósito. O OTZ avisa sobre a linha 28 de data/items/items.xml e informa que usou o catálogo OTB sem o XML de itens nem a aleatorização. O resumo mostra 0 erros e 2 avisos.',
  },
};

const fixCaseVideo: VideoMedia = {
  kind: 'videos',
  mp4: '/media/V2-fixcase-r1.mp4',
  webm: '/media/V2-fixcase-r1.webm',
  poster: '/media/V2-fixcase-poster-r2.webp',
  tracks: {
    en: '/media/V2-fixcase-r1.en.vtt',
    es: '/media/V2-fixcase-r1.es.vtt',
    'pt-br': '/media/V2-fixcase-r1.pt-br.vtt',
  },
  width: 1280, height: 720, version: 'v0.2.0', date: '2026-12-12', duration: '14 s', size: '171 KiB', previewRelease: 'v0.2.0',
  label: {
    en: 'Preview and fix filename case on Linux with --fix-case',
    es: 'Revisa y corrige mayúsculas y minúsculas en Linux con --fix-case',
    'pt-br': 'Revise e corrija maiúsculas e minúsculas no Linux com --fix-case',
  },
  transcript: {
    en: 'In these excerpts of the real terminal output, we run ./otz --check on a copy with two mismatched filenames. The report points to data/actions/actions.xml, line 4, for the Lua script reference. With ./otz --check --fix-case, we type yes for each rename: Items.xml becomes items.xml, and action.lua becomes Action.lua. A new ./otz --check reports 0 errors and 0 warnings.',
    es: 'En estos fragmentos de la salida real del terminal, ejecutamos ./otz --check en una copia con dos nombres que no coinciden. El informe señala data/actions/actions.xml, línea 4, para la referencia al script Lua. Con ./otz --check --fix-case, escribimos yes para confirmar cada cambio: Items.xml pasa a items.xml y action.lua pasa a Action.lua. Una nueva revisión con ./otz --check muestra 0 errores y 0 avisos.',
    'pt-br': 'Nestes trechos da saída real do terminal, rodamos ./otz --check numa cópia com dois nomes que não batem. O relatório aponta data/actions/actions.xml, linha 4, para a referência ao script Lua. Com ./otz --check --fix-case, digitamos yes para cada mudança: Items.xml vira items.xml e action.lua vira Action.lua. Uma nova checagem com ./otz --check mostra 0 erros e 0 avisos.',
  },
};

const bootVideo: VideoMedia = {
  kind: 'videos',
  mp4: '/media/V3-boot-r1.mp4',
  webm: '/media/V3-boot-r1.webm',
  poster: '/media/V3-boot-poster-r2.webp',
  tracks: {
    en: '/media/V3-boot-r1.en.vtt',
    es: '/media/V3-boot-r1.es.vtt',
    'pt-br': '/media/V3-boot-r1.pt-br.vtt',
  },
  width: 1280, height: 720, version: 'v0.2.0', date: '2026-12-12', duration: '10 s', size: '86 KiB',
  label: {
    en: 'Local test startup bound to 127.0.0.1',
    es: 'Arranque de prueba local limitado a 127.0.0.1',
    'pt-br': 'Inicialização de teste local presa em 127.0.0.1',
  },
  transcript: {
    en: 'In these startup excerpts, we run TFS_FORCE_LOOPBACK=1 ./otz. OTZ loads the configuration, SQLite database, items, scripts, mods and starter map. It listens on 127.0.0.1 on ports 7171 and 7172, then confirms that the server is online.',
    es: 'En estos fragmentos del inicio, ejecutamos TFS_FORCE_LOOPBACK=1 ./otz. OTZ carga la configuración, la base SQLite, los objetos, los scripts, los mods y el mapa inicial. Escucha en 127.0.0.1 en los puertos 7171 y 7172 y confirma que el servidor está en línea.',
    'pt-br': 'Nestes trechos da inicialização, rodamos TFS_FORCE_LOOPBACK=1 ./otz. O OTZ carrega a configuração, o banco SQLite, os itens, os scripts, os mods e o mapa inicial. Ele escuta em 127.0.0.1 nas portas 7171 e 7172 e confirma que o servidor está online.',
  },
};

const dockerVideo: VideoMedia = {
  kind: 'videos',
  mp4: '/media/V4-docker-r1.mp4',
  webm: '/media/V4-docker-r1.webm',
  poster: '/media/V4-docker-r1-poster.webp',
  tracks: {
    en: '/media/V4-docker-r1.en.vtt',
    es: '/media/V4-docker-r1.es.vtt',
    'pt-br': '/media/V4-docker-r1.pt-br.vtt',
  },
  width: 1280,
  height: 720,
  version: 'v0.2.0',
  date: '2026-12-15',
  duration: '16 s',
  size: '150 KiB',
  label: {
    en: 'Local test stack with Docker Compose and MariaDB',
    es: 'Entorno de prueba local con Docker Compose y MariaDB',
    'pt-br': 'Ambiente de teste local com Docker Compose e MariaDB',
  },
  transcript: {
    en: 'In these excerpts of the real terminal output, we run bash deploy/docker-local.sh to build the OTZ image and start the local Compose stack. MariaDB passes its health check, OTZ starts, and the script prints the local endpoint on 127.0.0.1:7171 for client 8.60. Running ps and logs confirms MariaDB stays internal on port 3306 while OTZ binds 127.0.0.1:7171-7172 and comes online. Finally, bash deploy/docker-local.sh down stops and removes both containers and networks cleanly. The clip shows the optional Unix terminal shortcut over the same docker-compose.local.yml.',
    es: 'En estos fragmentos de la salida real del terminal, ejecutamos bash deploy/docker-local.sh para compilar la imagen de OTZ y levantar el entorno local con Compose. MariaDB supera su comprobación de salud, OTZ arranca y el script muestra el acceso local en 127.0.0.1:7171 para cliente 8.60. Al ejecutar ps y logs se confirma que MariaDB queda interno en el puerto 3306 mientras OTZ escucha en 127.0.0.1:7171-7172 y queda en línea. Por último, bash deploy/docker-local.sh down detiene y quita los contenedores y redes limpiamente. El video muestra el atajo opcional de terminal Unix sobre el mismo docker-compose.local.yml.',
    'pt-br': 'Nestes trechos da saída real do terminal, rodamos bash deploy/docker-local.sh para gerar a imagem do OTZ e subir o ambiente local com Compose. O MariaDB passa na checagem de saúde, o OTZ inicia e o script mostra o endereço local em 127.0.0.1:7171 para cliente 8.60. Rodar ps e logs confirma que o MariaDB fica interno na porta 3306 enquanto o OTZ escuta em 127.0.0.1:7171-7172 e fica online. Por fim, bash deploy/docker-local.sh down para e remove contêineres e redes de forma limpa. O vídeo mostra o atalho opcional de terminal Unix sobre o mesmo docker-compose.local.yml.',
  },
};

export const gallery: Media[] = [
  checkVideo, fixCaseVideo, bootVideo, dockerVideo,
  ...(available.includes('otz-cli-r1.png') ? [cli] : []),
  diagrams.architecture, diagrams.docker, diagrams.migration,
];
