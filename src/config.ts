export const siteURL = process.env.SITE_URL || 'https://otzengine.dev';
export const github = 'https://github.com';
export const engineRepo = 'bitebait/otz';
export const siteRepo = 'bitebait/otz-site';
export const engine = `${github}/${engineRepo}`;
export const siteSource = `${github}/${siteRepo}`;

export const locales = {
  en: { label: 'English', lang: 'en' },
  es: { label: 'Español', lang: 'es' },
  'pt-br': { label: 'Português', lang: 'pt-BR' },
} as const;
export type Locale = keyof typeof locales;
export const languages = Object.keys(locales) as Locale[];
export const languagePreferenceKey = 'otz-language';
export const externalRel = 'noopener noreferrer';
export const ugcRel = `${externalRel} nofollow ugc`;
export const relFor = (href: string) => /^https?:/i.test(href) ? externalRel : undefined;

export const links = {
  releases: `${engine}/releases`,
  latest: `${engine}/releases/latest`,
  ghcr: 'https://ghcr.io/bitebait/otz',
  discussions: `${engine}/discussions`,
  datapackFeedback: `${engine}/discussions/1`,
  issues: `${engine}/issues`,
  security: `${engine}/security`,
  submitIssue: `${siteSource}/issues/new?template=list-server.yml`,
  pullRequests: `${siteSource}/pulls`,
  template: '/server-template.json',
};

export const pageSlugs = ['', 'download', 'changelog', 'compare', 'servers', 'servers/submit', 'media', 'links', 'roadmap', 'about', 'faq', 'legal'] as const;
export const guides = ['install', 'migration', 'upgrading', 'operations', 'compatibility', 'configuration', 'security', 'contributing'];
export const pathFor = (locale: Locale, slug = '') => `/${locale}/${slug ? `${slug}/` : ''}`;
