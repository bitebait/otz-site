import type { Locale } from '../config';

export type CompatCell = 'pass' | 'pass_note' | 'untested';

export const compatibilityRows: { revision: string; reference: boolean; cells: CompatCell[] }[] = [
  { revision: 'r3749', reference: false, cells: ['pass_note', 'untested', 'untested'] },
  { revision: 'r3777', reference: true, cells: ['pass', 'untested', 'pass'] },
  { revision: 'r3884', reference: false, cells: ['pass', 'pass', 'pass'] },
  { revision: 'r3973', reference: false, cells: ['pass', 'untested', 'untested'] },
];

export const compatibility = {
  en: {
    sectionLead: 'Your legacy TFS 0.4 datapack (r3749 to r3973), SQLite, MySQL or MariaDB database and AAC website run as is, with opt-in config.lua features ready when you want them.',
    tableCaption: 'Tested TFS 0.4 revisions by database engine',
    columns: ['Revision', 'SQLite', 'MySQL', 'MariaDB'],
    referenceBadge: 'reference',
    statuses: { pass: 'Tested', pass_note: 'Tested*', untested: '-', untestedSr: 'Not tested' },
    legendUntested: '- Not tested.',
    legendR3749: '* r3749 note: remove the upstream trailing comma in data/lib/000-constant.lua before starting OTZ.',
    aacHeading: 'Account websites (AAC)',
    aacNote: 'Tested on MySQL and MariaDB.',
    aacs: [
      ['MyAAC + Gesior Shop', 'Registration, login, shop, rankings and bans tested.'],
      ['Gesior2012', 'Login flow checked (integer accounts.email_new_time and PHP bcmath; details in the migration guide).'],
      ['Znote AAC', 'Registration, login, rankings and bans checked.'],
    ],
    limitsHeading: 'Current limits: OTX2 and TFS 0.3.7',
    limitsItems: [
      'OTX2: selected config.lua options work (AutoLoot, monsters walking on fields, abbreviated damage, absorption cap), while full OTX2 datapacks are not validated yet.',
      'TFS 0.3.7: opt-in options pass automated tests; full 0.3.7 datapack runs are still pending.',
    ],
    cta: 'See full compatibility matrix',
  },
  es: {
    sectionLead: 'Tu datapack antiguo de TFS 0.4 (r3749 a r3973), base SQLite, MySQL o MariaDB y sitio AAC corren tal cual están, con opciones opt-in en config.lua listas cuando las necesites.',
    tableCaption: 'Revisiones de TFS 0.4 probadas por motor de base de datos',
    columns: ['Revisión', 'SQLite', 'MySQL', 'MariaDB'],
    referenceBadge: 'referencia',
    statuses: { pass: 'Probado', pass_note: 'Probado*', untested: '-', untestedSr: 'Sin probar' },
    legendUntested: '- Sin probar.',
    legendR3749: '* Nota de r3749: quita la coma sobrante al final de data/lib/000-constant.lua antes de iniciar OTZ.',
    aacHeading: 'Sitios web de cuentas (AAC)',
    aacNote: 'Probado en MySQL y MariaDB.',
    aacs: [
      ['MyAAC + Gesior Shop', 'Registro, login, tienda, rankings y bloqueos probados.'],
      ['Gesior2012', 'Inicio de sesión comprobado (accounts.email_new_time entero y bcmath de PHP; detalles en la guía de migración).'],
      ['Znote AAC', 'Registro, login, rankings y bloqueos comprobados.'],
    ],
    limitsHeading: 'Límites actuales: OTX2 y TFS 0.3.7',
    limitsItems: [
      'OTX2: existen opciones activables en config.lua (AutoLoot, monstruos sobre fields, daño abreviado, límite de absorción), pero los datapacks OTX2 completos aún no están validados.',
      'TFS 0.3.7: las opciones activables pasan pruebas automatizadas; aún falta validar un datapack 0.3.7 completo.',
    ],
    cta: 'Ver matriz completa de compatibilidad',
  },
  'pt-br': {
    sectionLead: 'Seu datapack antigo de TFS 0.4 (r3749 a r3973), banco SQLite, MySQL ou MariaDB e site AAC rodam como estão, com recursos opt-in no config.lua prontos quando você precisar.',
    tableCaption: 'Revisões do TFS 0.4 testadas por banco de dados',
    columns: ['Revisão', 'SQLite', 'MySQL', 'MariaDB'],
    referenceBadge: 'referência',
    statuses: { pass: 'Testado', pass_note: 'Testado*', untested: '-', untestedSr: 'Não testado' },
    legendUntested: '- Não testado.',
    legendR3749: '* Nota da r3749: remova a vírgula sobrando no final de data/lib/000-constant.lua antes de iniciar o OTZ.',
    aacHeading: 'Sites de contas (AAC)',
    aacNote: 'Testado em MySQL e MariaDB.',
    aacs: [
      ['MyAAC + Gesior Shop', 'Cadastro, login, loja, rankings e bans testados.'],
      ['Gesior2012', 'Login validado (accounts.email_new_time inteiro e bcmath do PHP; detalhes no guia de migração).'],
      ['Znote AAC', 'Cadastro, login, rankings e bans conferidos.'],
    ],
    limitsHeading: 'Limites atuais: OTX2 e TFS 0.3.7',
    limitsItems: [
      'OTX2: opções selecionadas no config.lua funcionam (AutoLoot, monstros em fields, dano abreviado, limite de absorção), mas datapacks OTX2 completos ainda não foram validados.',
      'TFS 0.3.7: opções configuráveis passam em testes automatizados; falta validar um datapack 0.3.7 completo.',
    ],
    cta: 'Ver matriz completa de compatibilidade',
  },
} satisfies Record<Locale, {
  sectionLead: string;
  tableCaption: string;
  columns: string[];
  referenceBadge: string;
  statuses: { pass: string; pass_note: string; untested: string; untestedSr: string };
  legendUntested: string;
  legendR3749: string;
  aacHeading: string;
  aacNote: string;
  aacs: [string, string][];
  limitsHeading: string;
  limitsItems: string[];
  cta: string;
}>;
