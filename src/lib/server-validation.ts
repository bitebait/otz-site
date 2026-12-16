const shorteners = new Set(['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'cutt.ly', 'rb.gy', 'shorturl.at']);
const reservedHost = /\.(localhost|local|internal|test|example|invalid|lan|home|onion|arpa)$/;
const bidiControl = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/u;
const unsafeText = /[<>\r\n\p{Cc}\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]|https?:\/\/|www\./iu;
const privateText = /\/home\/|\{\{|PENDING_|file:\/\/|localhost|\b(?:\d{1,3}\.){3}\d{1,3}\b/iu;
const emoji = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u;
const regions = new Set(['BR', 'LATAM', 'NA', 'EU', 'AS', 'OC', 'AF']);
const styles = new Set(['Real Map', 'Baiak', 'Custom', 'PvP', 'Outro']);
const languageCodes = new Set(['en', 'es', 'pt-br', 'other']);
const formLocales = new Set(['en', 'es', 'pt-br']);
const reservedSlugs = new Set(['otzgo', 'index', 'official', 'template', 'submit', 'api']);
const slugPattern = /^[a-z0-9-]{3,40}$/;
const versionPattern = /^v[0-9]+\.[0-9]+\.[0-9]+$/;
const officialName = /Official Public Test Server/i;

export const officialHost = 'test.otzengine.dev';

export class InputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InputError';
  }
}

function isIPAddress(host: string): boolean {
  if (host.includes(':')) return true;
  const labels = host.split('.');
  if (labels.length !== 4) return false;
  return labels.every((label) => /^\d{1,3}$/.test(label) && Number(label) <= 255);
}

export function publicURL(value: unknown): string {
  if (typeof value !== 'string' || value.length > 200 || /[\s\\<>]/.test(value)) throw new Error('use a public HTTPS URL');
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('use a public HTTPS URL');
  }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || (url.port && url.port !== '443')) {
    throw new Error('use HTTPS on port 443, without credentials or a query');
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
  const labels = host.split('.');
  if (!host.includes('.') || !/^[a-z0-9.-]+$/.test(host) || /(^|\.)xn--/.test(host) || isIPAddress(host) ||
      labels.every((label) => /^\d+$/.test(label)) || labels.some((label) => /^0x[0-9a-f]+$/i.test(label)) ||
      reservedHost.test(host) || shorteners.has(host)) {
    throw new Error('use a public HTTPS domain without a shortener or credentials');
  }
  return host;
}

export function publicContact(value: unknown): void {
  if (typeof value !== 'string' || value.length > 200) throw new Error('contact must be one public address');
  if (!value.startsWith('mailto:')) {
    publicURL(value);
    return;
  }
  const match = /^mailto:([^@\s]+)@([^@\s]+)$/.exec(value);
  const domain = match?.[2].toLowerCase().replace(/\.$/, '');
  if (!domain || !/^[a-z0-9.-]+$/.test(domain) || !domain.includes('.') || reservedHost.test(domain) || shorteners.has(domain)) {
    throw new Error('contact must be one public HTTPS or mailto address');
  }
}

function isShouting(value: string): boolean {
  return /\p{Lu}{5,}/u.test(value) || (value.replace(/[^\p{L}]/gu, '').length > 3 && !/\p{Ll}/u.test(value));
}

export function assertPlainServerText(server: {
  name?: string;
  rates?: string;
  style_other?: string;
  description?: string | Record<string, string>;
}): void {
  const description = server.description;
  const descriptionValues = typeof description === 'string' ? [description] : Object.values(description || {});
  const prose = [server.name, server.rates, server.style_other, ...descriptionValues].filter(Boolean);
  const shouted = [server.name, ...descriptionValues].filter(Boolean);
  if (prose.some((value) => !String(value).trim() || unsafeText.test(String(value)) || privateText.test(String(value))) ||
      emoji.test(server.name || '') || shouted.some((value) => isShouting(String(value)))) {
    throw new Error('use plain, readable text; names must be emoji-free');
  }
}

function reject(message = 'invalid input'): never {
  throw new InputError(message);
}

function deriveSlug(name: string, host: string): string {
  const fromName = name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/g, '');
  const fromHost = host.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/g, '');
  const candidate = slugPattern.test(fromName) ? fromName : fromHost;
  if (!slugPattern.test(candidate) || reservedSlugs.has(candidate)) reject('use a public server name');
  return candidate;
}

function blurb(value: unknown): string {
  if (typeof value !== 'string' || value.length < 1 || value.length > 200) reject();
  return value;
}

function port(value: unknown): number | undefined {
  if (value == null || value === '') return undefined;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 65535) reject();
  return value;
}

function normalizeVersion(value: unknown): string | undefined {
  if (value == null || value === '') return undefined;
  if (typeof value !== 'string') reject();
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const normalized = /^\d+\.\d+\.\d+$/.test(trimmed) ? `v${trimmed}` : trimmed;
  if (!versionPattern.test(normalized)) reject();
  return normalized;
}

const plainEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function normalizeContact(value: unknown): string | undefined {
  if (value == null || value === '') return undefined;
  if (typeof value !== 'string') reject();
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const contact = !trimmed.startsWith('mailto:') && !trimmed.startsWith('https:') && plainEmail.test(trimmed)
    ? `mailto:${trimmed}`
    : trimmed;
  publicContact(contact);
  return contact;
}

export function sanitizeNote(value: string): string {
  return value
    .replace(/[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/gu, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('[', '&#91;')
    .replaceAll(']', '&#93;')
    .replaceAll('`', '&#96;')
    .replace(/@(?=[A-Za-z0-9])/g, '@\u200b')
    .replace(/(?<!&)#(?=\d)/g, '#\u200b');
}

export function utcDay(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function buildCommunityServer(input: unknown, today: string): {
  entry: Record<string, unknown>;
  note: string;
  slug: string;
  host: string;
} {
  if (!input || typeof input !== 'object' || Array.isArray(input)) reject();
  const body = input as Record<string, unknown>;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) reject();
  if (Object.hasOwn(body, 'official') || Object.hasOwn(body, 'logo')) reject();
  if (body.status != null && body.status !== 'community') reject();
  if (body.consent !== true) reject();
  if (typeof body.name !== 'string' || body.name.length < 2 || body.name.length > 40 || officialName.test(body.name)) reject();
  if (body.protocol != null && body.protocol !== '8.60') reject();
  const version = normalizeVersion(body.otz_version);
  if (typeof body.region !== 'string' || !regions.has(body.region)) reject();
  if (typeof body.style !== 'string' || !styles.has(body.style)) reject();
  if (typeof body.rates !== 'string' || body.rates.length < 1 || body.rates.length > 80) reject();
  if (Object.hasOwn(body, 'slug')) {
    if (typeof body.slug !== 'string' || !slugPattern.test(body.slug) || reservedSlugs.has(body.slug) || body.slug.includes('..')) reject();
  }
  const host = publicURL(body.url);
  if (host === officialHost) reject();
  const slug = deriveSlug(body.name, host);
  if (typeof body.slug === 'string' && body.slug !== slug) reject();
  let styleOther: string | undefined;
  if (body.style === 'Outro') {
    if (typeof body.style_other !== 'string' || body.style_other.length < 1 || body.style_other.length > 20) reject();
    styleOther = body.style_other;
  } else if (body.style_other != null && body.style_other !== '') {
    reject();
  }
  const locale = typeof body.locale === 'string' && formLocales.has(body.locale) ? body.locale : '';
  let languages: string[];
  if (body.languages == null) {
    languages = [locale || 'en'];
  } else {
    if (!Array.isArray(body.languages) || body.languages.length < 1 || body.languages.length > 4) reject();
    if (new Set(body.languages).size !== body.languages.length || body.languages.some((item) => typeof item !== 'string' || !languageCodes.has(item))) reject();
    languages = [...body.languages] as string[];
  }
  let description: string | Record<string, string>;
  if (typeof body.description === 'string') {
    description = blurb(body.description);
  } else if (body.description && typeof body.description === 'object' && !Array.isArray(body.description)) {
    const source = body.description as Record<string, unknown>;
    const descriptions: Record<string, string> = {};
    for (const key of ['en', 'es', 'pt-br']) {
      if (source[key] != null && source[key] !== '') descriptions[key] = blurb(source[key]);
    }
    if (!Object.keys(descriptions).length) reject();
    description = descriptions;
  } else {
    reject();
  }
  const contact = normalizeContact(body.contact);
  let note = '';
  if (body.verification_note != null && body.verification_note !== '') {
    if (typeof body.verification_note !== 'string' || body.verification_note.length > 500 || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(body.verification_note) || bidiControl.test(body.verification_note)) reject();
    note = body.verification_note;
  }
  if (typeof body.turnstile_token !== 'string' || body.turnstile_token.length < 1 || body.turnstile_token.length > 2048) reject();
  const login = port(body.login_port);
  const game = port(body.game_port);
  const entry: Record<string, unknown> = {
    $schema: '../servers.schema.json',
    slug,
    name: body.name,
    url: body.url,
    region: body.region,
    protocol: '8.60',
    style: body.style,
    rates: body.rates,
    description,
    languages,
    status: 'community',
    listed_on: today,
    last_confirmed: today,
  };
  if (version) entry.otz_version = version;
  if (styleOther) entry.style_other = styleOther;
  if (contact) entry.contact = contact;
  if (login) entry.login_port = login;
  if (game) entry.game_port = game;
  assertPlainServerText(entry as { name: string; rates: string; style_other?: string; description: string | Record<string, string> });
  if (Object.hasOwn(entry, 'official') || Object.hasOwn(entry, 'logo')) reject();
  return { entry, note, slug, host };
}
