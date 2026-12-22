import enCopy from './i18n/en.json';
import esCopy from './i18n/es.json';
import ptCopy from './i18n/pt-br.json';
import type { Locale } from '../config';
import { releaseTag } from '../lib/release';

function withRelease<T>(value: T): T {
  if (typeof value === 'string') return value.replaceAll('{releaseTag}', releaseTag) as T;
  if (Array.isArray(value)) return value.map((item) => withRelease(item)) as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) out[key] = withRelease(item);
    return out as T;
  }
  return value;
}

export const editorial = {
  en: withRelease(enCopy),
  es: withRelease(esCopy),
  'pt-br': withRelease(ptCopy),
};

export const ui = {
  en: {
    nav: { home: 'Home', docs: 'Docs', download: 'Download', changelog: 'Changelog', servers: 'Servers', media: 'Media', links: 'Links', compare: 'Benchmarks', roadmap: 'Roadmap', about: 'About', legal: 'Legal' },
    skip: 'Skip to content', language: 'Language', menu: 'Menu', theme: 'Change color theme',
    project: 'Project', community: 'Community', credits: 'Built on OpenTibia, TFS 0.4 r3777 (Fir3element), and the OTX/TFS communities.',
    independent: 'OTZ is independent of CipSoft GmbH.', trademark: 'Tibia is a registered trademark of CipSoft GmbH. OTZ does not distribute official clients, sprites, graphics, or maps.', rightsBefore: 'Rights holders: report concerns via ', rightsOr: ' or ', faq: 'FAQ', copy: 'Copy command', copied: 'Copied', copyError: 'Select and copy the command manually.',
    quick: 'Quick start', features: 'In practice', limit: 'OTX2 coverage', changes: `New in ${releaseTag}`,
    compare: 'OTZ Benchmarks', details: 'View all benchmarks and method', methodology: 'Environment and scenario', metric: 'Metric', measuredValue: 'Measured value', environment: 'Environment and scenario', pending: 'Pending',
    servers: 'Community servers running OTZ', serversTitle: 'OTZ Server Directory', serversLead: 'OpenTibia 8.60 community servers running OTZ, submitted by their administrators.', serversHomeLead: 'List your OpenTibia 8.60 server running OTZ for free, or browse community worlds.', list: 'List your server', allServers: 'Browse full directory', moderation: 'Every entry is reviewed before going live.',
    serverCountSingular: '{count} server listed', serverCountPlural: '{count} servers listed',
    colServer: 'Server', colConnection: 'Connection', colRegion: 'Region', colStyle: 'Style', colRates: 'Rates', colVersion: 'Version', colAction: 'Visit', portsLabel: 'Ports',
    copyAddress: 'Copy address', addressCopied: 'Copied', copyAddressError: 'Select and copy the address manually.', openSite: 'Open server site', homeServerInvite: 'Running an 8.60 server on OTZ?',
    communityEyebrow: 'Community showcase', communityInviteBody: 'Add yours to the free list. The goal is simply to help development by encouraging more people to test real servers and report bugs.',
    footerProduct: 'Product', footerDocs: 'Documentation', footerCommunity: 'Community', footerProject: 'Project',
    overview: 'Overview', discussions: 'GitHub Discussions', issues: 'Issues', licensePrivacy: 'License and privacy',
    term: {
      tablistLabel: 'Terminal execution mode', tabNative: 'Native', tabDocker: 'Docker',
      pause: 'Pause', resume: 'Resume', toggleLabel: 'Pause or resume terminal animation',
      restart: 'Restart', restartLabel: 'Restart terminal animation',
      phaseCompose: 'compose', phaseCheck: 'check', phaseBoot: 'boot', phaseOnline: 'online',
      noteNative: `Shortened output from ./otz --check and ./otz (${releaseTag}).`,
      noteDocker: `Shortened example output from docker compose -f docker-compose.local.yml with MariaDB on 127.0.0.1 (${releaseTag}).`,
      panelAriaNative: `OTZ ${releaseTag} native terminal output`,
      panelAriaDocker: `OTZ ${releaseTag} local Docker terminal output`,
    },
    filters: 'Filters', any: 'All', region: 'Region', style: 'Style', status: 'Status', other: 'Other', empty: 'No servers match these filters.', emptyCatalog: 'No community servers listed yet.',
    rates: 'Rates', confirmed: 'Last confirmed', protocol: 'Protocol', versionPending: 'Version pending confirmation', serverSite: 'Server website',
    login: 'Login and status', game: 'Game', view: 'View the guide', transparency: 'How OTZ is built', compatibility: 'Compatibility', configuration: 'config.lua Reference',
    installation: 'Installation', migration: 'Migration', upgrading: 'Upgrading OTZ', operation: 'Operation', security: 'Security', repo: 'Repository', releases: 'Releases',
    download: 'Download OTZ', screenshots: 'Screenshots', diagrams: 'Diagrams', videos: 'Videos', noMedia: 'No media matches this filter.',
    openFullSize: 'Open full size',
    releaseNotes: 'Release notes', fullChangelog: 'Full changelog', reproduce: 'How to reproduce', transcript: 'Transcript', editOnGitHub: 'Suggest an edit', breadcrumb: 'Breadcrumb',
    cli: 'OTZ command line', mediaIntro: 'OTZ in use: terminal captures, demos and diagrams.',
    checkFeedbackBefore: 'Tried ', checkFeedbackAfter: ' on your datapack?', checkFeedbackLink: 'Share results in Discussion #1',
    stageNow: 'current',
    benchmarksScopeLabel: `Measured results (${releaseTag})`,
    statusLabels: { verified: 'Verified', community: 'Community' },
    compatAndLimits: 'Compatibility and limits',
    osLabels: { unix: 'Linux / macOS', windows: 'Windows', docker: 'Docker' },
  },
  es: {
    nav: { home: 'Inicio', docs: 'Docs', download: 'Descargar', changelog: 'Changelog', servers: 'Servidores', media: 'Multimedia', links: 'Enlaces', compare: 'Benchmarks', roadmap: 'Hoja de ruta', about: 'Acerca de', legal: 'Información legal' },
    skip: 'Saltar al contenido', language: 'Idioma', menu: 'Menú', theme: 'Cambiar tema de color',
    project: 'Proyecto', community: 'Comunidad', credits: 'Basado en OpenTibia, TFS 0.4 r3777 (Fir3element) y las comunidades OTX/TFS.',
    independent: 'OTZ es independiente de CipSoft GmbH.', trademark: 'Tibia es una marca registrada de CipSoft GmbH. OTZ no distribuye cliente, sprites, gráficos ni mapas oficiales.', rightsBefore: 'Titulares de derechos: usa ', rightsOr: ' o ', faq: 'Preguntas frecuentes', copy: 'Copiar comando', copied: 'Copiado', copyError: 'Selecciona y copia el comando manualmente.',
    quick: 'Inicio rápido', features: 'En la práctica', limit: 'Cobertura de OTX2', changes: `Novedades de ${releaseTag}`,
    compare: 'Benchmarks de OTZ', details: 'Ver todos los benchmarks y el método', methodology: 'Entorno y escenario', metric: 'Métrica', measuredValue: 'Valor medido', environment: 'Entorno y escenario', pending: 'Pendiente',
    servers: 'Servidores de la comunidad con OTZ', serversTitle: 'Directorio de servidores OTZ', serversLead: 'Servidores comunitarios OpenTibia 8.60 corriendo OTZ, registrados por sus administradores.', serversHomeLead: 'Registra gratis tu servidor OpenTibia 8.60 con OTZ o explora mundos de la comunidad.', list: 'Registrar servidor', allServers: 'Ver directorio completo', moderation: 'Cada registro se revisa antes de publicarlo.',
    serverCountSingular: '{count} servidor listado', serverCountPlural: '{count} servidores listados',
    colServer: 'Servidor', colConnection: 'Conexión', colRegion: 'Región', colStyle: 'Estilo', colRates: 'Rates', colVersion: 'Versión', colAction: 'Acceder', portsLabel: 'Puertos',
    copyAddress: 'Copiar dirección', addressCopied: 'Copiado', copyAddressError: 'Selecciona y copia la dirección manualmente.', openSite: 'Abrir web del servidor', homeServerInvite: '¿Tienes un servidor 8.60 con OTZ?',
    communityEyebrow: 'Vitrina de la comunidad', communityInviteBody: 'Súmalo a la lista gratuita. El objetivo es solo ayudar al desarrollo, animando a más personas a probar servidores reales y reportar fallos.',
    footerProduct: 'Producto', footerDocs: 'Documentación', footerCommunity: 'Comunidad', footerProject: 'Proyecto',
    overview: 'Resumen', discussions: 'GitHub Discussions', issues: 'Issues', licensePrivacy: 'Licencia y privacidad',
    term: {
      tablistLabel: 'Modo de ejecución del terminal', tabNative: 'Nativo', tabDocker: 'Docker',
      pause: 'Pausar', resume: 'Continuar', toggleLabel: 'Pausar o continuar la animación del terminal',
      restart: 'Reiniciar', restartLabel: 'Reiniciar la animación del terminal',
      phaseCompose: 'compose', phaseCheck: 'check', phaseBoot: 'boot', phaseOnline: 'online',
      noteNative: `Salida resumida de ./otz --check y ./otz (${releaseTag}).`,
      noteDocker: `Salida de ejemplo resumida de docker compose -f docker-compose.local.yml con MariaDB en 127.0.0.1 (${releaseTag}).`,
      panelAriaNative: `Salida del terminal nativo de OTZ ${releaseTag}`,
      panelAriaDocker: `Salida del terminal Docker local de OTZ ${releaseTag}`,
    },
    filters: 'Filtros', any: 'Todos', region: 'Región', style: 'Estilo', status: 'Estado', other: 'Otro', empty: 'Ningún servidor coincide con estos filtros.', emptyCatalog: 'Aún no hay servidores de la comunidad en la lista.',
    rates: 'Rates', confirmed: 'Última confirmación', protocol: 'Protocolo', versionPending: 'Versión pendiente de confirmación', serverSite: 'Web del servidor',
    login: 'Login y estado', game: 'Juego', view: 'Ver la guía', transparency: 'Cómo se construye OTZ', compatibility: 'Compatibilidad', configuration: 'Referencia de config.lua',
    installation: 'Instalación', migration: 'Migración', upgrading: 'Actualizar OTZ', operation: 'Operación', security: 'Seguridad', repo: 'Repositorio', releases: 'Versiones',
    download: 'Descargar OTZ', screenshots: 'Capturas', diagrams: 'Diagramas', videos: 'Vídeos', noMedia: 'No hay archivos que coincidan con este filtro.',
    openFullSize: 'Abrir en tamaño real',
    releaseNotes: 'Notas de la versión', fullChangelog: 'Historial de cambios', reproduce: 'Cómo reproducir las pruebas', transcript: 'Transcripción', editOnGitHub: 'Sugerir edición', breadcrumb: 'Ruta de navegación',
    cli: 'Línea de comandos de OTZ', mediaIntro: 'OTZ en uso: capturas de terminal, demostraciones y diagramas.',
    checkFeedbackBefore: '¿Probaste ', checkFeedbackAfter: ' en tu datapack?', checkFeedbackLink: 'Comparte resultados en Discussions (#1)',
    stageNow: 'actual',
    benchmarksScopeLabel: `Mediciones reales (${releaseTag})`,
    statusLabels: { verified: 'Verificado', community: 'Comunidad' },
    compatAndLimits: 'Compatibilidad y límites',
    osLabels: { unix: 'Linux / macOS', windows: 'Windows', docker: 'Docker' },
  },
  'pt-br': {
    nav: { home: 'Início', docs: 'Docs', download: 'Baixar', changelog: 'Changelog', servers: 'Servidores', media: 'Mídia', links: 'Links', compare: 'Benchmarks', roadmap: 'Roadmap', about: 'Sobre', legal: 'Informações legais' },
    skip: 'Ir para o conteúdo', language: 'Idioma', menu: 'Menu', theme: 'Trocar tema de cores',
    project: 'Projeto', community: 'Comunidade', credits: 'Baseado em OpenTibia, TFS 0.4 r3777 (Fir3element) e nas comunidades OTX/TFS.',
    independent: 'O OTZ é independente da CipSoft GmbH.', trademark: 'Tibia é marca registrada da CipSoft GmbH. O OTZ não distribui cliente, sprites, gráficos nem mapas oficiais.', rightsBefore: 'Titulares de direitos: entre em contato via ', rightsOr: ' ou ', faq: 'Perguntas frequentes', copy: 'Copiar comando', copied: 'Copiado', copyError: 'Selecione e copie o comando manualmente.',
    quick: 'Início rápido', features: 'Na prática', limit: 'Cobertura do OTX2', changes: `Novidades da ${releaseTag}`,
    compare: 'Benchmarks do OTZ', details: 'Ver todos os benchmarks e o método', methodology: 'Ambiente e cenário', metric: 'Métrica', measuredValue: 'Valor medido', environment: 'Ambiente e cenário', pending: 'Pendente',
    servers: 'Servidores da comunidade com OTZ', serversTitle: 'Diretório de servidores OTZ', serversLead: 'Servidores da comunidade OpenTibia 8.60 rodando OTZ, cadastrados pelos próprios administradores.', serversHomeLead: 'Cadastre gratuitamente seu servidor OpenTibia 8.60 rodando OTZ ou explore mundos da comunidade.', list: 'Cadastrar servidor', allServers: 'Ver diretório completo', moderation: 'Cada cadastro é revisado antes de publicar.',
    serverCountSingular: '{count} servidor listado', serverCountPlural: '{count} servidores listados',
    colServer: 'Servidor', colConnection: 'Conexão', colRegion: 'Região', colStyle: 'Estilo', colRates: 'Rates', colVersion: 'Versão', colAction: 'Acessar', portsLabel: 'Portas',
    copyAddress: 'Copiar endereço', addressCopied: 'Copiado', copyAddressError: 'Selecione e copie o endereço manualmente.', openSite: 'Abrir site do servidor', homeServerInvite: 'Roda um servidor 8.60 com OTZ?',
    communityEyebrow: 'Vitrine da comunidade', communityInviteBody: 'Inclua o seu na lista gratuita. O intuito é só ajudar no desenvolvimento, incentivando mais pessoas a testarem servidores reais e reportarem problemas.',
    footerProduct: 'Produto', footerDocs: 'Documentação', footerCommunity: 'Comunidade', footerProject: 'Projeto',
    overview: 'Visão geral', discussions: 'GitHub Discussions', issues: 'Issues', licensePrivacy: 'Licença e privacidade',
    term: {
      tablistLabel: 'Modo de execução do terminal', tabNative: 'Nativo', tabDocker: 'Docker',
      pause: 'Pausar', resume: 'Continuar', toggleLabel: 'Pausar ou continuar a animação do terminal',
      restart: 'Reiniciar', restartLabel: 'Reiniciar a animação do terminal',
      phaseCompose: 'compose', phaseCheck: 'check', phaseBoot: 'boot', phaseOnline: 'online',
      noteNative: `Saída resumida de ./otz --check e ./otz (${releaseTag}).`,
      noteDocker: `Saída resumida de exemplo de docker compose -f docker-compose.local.yml com MariaDB em 127.0.0.1 (${releaseTag}).`,
      panelAriaNative: `Saída do terminal nativo do OTZ ${releaseTag}`,
      panelAriaDocker: `Saída do terminal Docker local do OTZ ${releaseTag}`,
    },
    filters: 'Filtros', any: 'Todos', region: 'Região', style: 'Estilo', status: 'Status', other: 'Outro', empty: 'Nenhum servidor corresponde a esses filtros.', emptyCatalog: 'Nenhum servidor da comunidade listado ainda.',
    rates: 'Rates', confirmed: 'Última confirmação', protocol: 'Protocolo', versionPending: 'Versão aguardando confirmação', serverSite: 'Site do servidor',
    login: 'Login e status', game: 'Jogo', view: 'Ver o guia', transparency: 'Como o OTZ é feito', compatibility: 'Compatibilidade', configuration: 'Referência do config.lua',
    installation: 'Instalação', migration: 'Migração', upgrading: 'Atualizar o OTZ', operation: 'Operação', security: 'Segurança', repo: 'Repositório', releases: 'Releases',
    download: 'Baixar o OTZ', screenshots: 'Capturas', diagrams: 'Diagramas', videos: 'Vídeos', noMedia: 'Nenhum arquivo corresponde a esse filtro.',
    openFullSize: 'Abrir em tamanho real',
    releaseNotes: 'Notas da versão', fullChangelog: 'Changelog completo', reproduce: 'Como reproduzir', transcript: 'Transcrição', editOnGitHub: 'Sugerir edição', breadcrumb: 'Trilha de navegação',
    cli: 'Linha de comando do OTZ', mediaIntro: 'O OTZ em uso: capturas de terminal, demonstrações e diagramas.',
    checkFeedbackBefore: 'Testou ', checkFeedbackAfter: ' no seu datapack?', checkFeedbackLink: 'Compartilhe na Discussion #1',
    stageNow: 'atual',
    benchmarksScopeLabel: `Medições reais (${releaseTag})`,
    statusLabels: { verified: 'Verificado', community: 'Comunidade' },
    compatAndLimits: 'Compatibilidade e limites',
    osLabels: { unix: 'Linux / macOS', windows: 'Windows', docker: 'Docker' },
  },
} satisfies Record<Locale, Record<string, unknown>>;
