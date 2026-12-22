import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { cardSvg, renderDocCard, wrapTitle } from '../scripts/doc-og.mjs';
import { latestOf } from '../scripts/lastmod.mjs';
import { runIndexNow, urlsForChanges } from '../scripts/indexnow-ping.mjs';
import { guideSteps, migrationSections } from '../src/lib/howto.ts';
import { faqPages } from '../src/data/faq.ts';
import { reproducibleMethod } from '../src/data/method.ts';
import { breadcrumbList, faqPage, howTo, softwareSourceCode, sourceLicense } from '../src/lib/jsonld.ts';
import { securityExpires } from '../src/lib/security-expires.ts';
import { buildLlmsFull } from '../src/lib/llms-full.ts';
import { sourcesFor } from '../src/lib/lastmod.ts';
import { buildFeed } from '../src/pages/releases.xml.ts';

const siteRoot = new URL('..', import.meta.url);

describe('machine-readable pages', () => {
  it('builds the English doc bundle from the release tag without frontmatter', () => {
    const text = buildLlmsFull('v0.2.0', 'https://otzengine.dev');
    assert.match(text, /OpenTibia 8\.60 server engine in Go for TFS 0\.4 datapacks/);
    assert.doesNotMatch(text, /definitive|run as is/i);
    assert.match(text, /release v0\.2\.0/);
    assert.match(text, /v0\.3\.0 is in final testing, with no release date yet\. Production stays on v0\.2\.0\. https:\/\/otzengine\.dev\/en\/roadmap\/#v0-3-0-preview/);
    assert.match(text, /https:\/\/otzengine\.dev\/llms\.txt/);
    assert.match(text, /https:\/\/otzengine\.dev\/releases\.xml/);
    assert.match(text, /Follow this path to go from a local test/);
    assert.equal(text.includes('Set it up without mistakes'), false);
    assert.equal(text.includes('<!--'), false);
    assert.equal(/^---/m.test(text), false);
  });

  it('publishes an Atom feed from the changelog dates', () => {
    const feed = buildFeed('https://otzengine.dev');
    assert.match(feed, /http:\/\/www\.w3\.org\/2005\/Atom/);
    assert.match(feed, /<title>OTZ v0\.2\.0<\/title>/);
    assert.match(feed, /<updated>2026-12-15T00:00:00Z<\/updated>/);
    assert.match(feed, /<updated>2026-12-08T00:00:00Z<\/updated>/);
    assert.match(feed, /application\/atom\+xml/);
  });

  it('points security.txt at private vulnerability reporting', () => {
    const source = readFileSync(new URL('./src/pages/.well-known/security.txt.ts', siteRoot), 'utf8');
    assert.match(source, /Contact: https:\/\/github\.com\/bitebait\/otz\/security\/advisories\/new/);
    assert.match(source, /Policy: https:\/\/github\.com\/bitebait\/otz\/blob\/main\/SECURITY\.md/);
    assert.match(source, /Canonical: https:\/\/otzengine\.dev\/\.well-known\/security\.txt/);
    assert.match(source, /Preferred-Languages: en, pt-BR, es/);
    assert.match(source, /securityExpires\(\)/);
    const from = new Date('2026-12-20T12:00:00Z');
    const expires = securityExpires(from);
    const expected = new Date(Date.UTC(2026, 11, 20));
    expected.setUTCDate(expected.getUTCDate() + 350);
    assert.equal(expires, `${expected.toISOString().slice(0, 10)}T00:00:00Z`);
    const days = (Date.parse(expires) - from.getTime()) / 86_400_000;
    assert.ok(days > 300 && days < 365);
  });
});

describe('structured data helpers', () => {
  it('describes the Go source and a FAQ page', () => {
    const code = softwareSourceCode({
      url: 'https://otzengine.dev/en/',
      dateModified: '2026-12-15',
      version: 'v0.2.0',
    });
    assert.equal(code['@type'], 'SoftwareSourceCode');
    assert.equal(code.codeRepository, 'https://github.com/bitebait/otz');
    assert.equal(code.programmingLanguage, 'Go');
    assert.equal(code.license, sourceLicense);
    assert.equal(code.version, 'v0.2.0');
    const faq = faqPage(
      [{ question: 'Where is the source?', answer: 'https://github.com/bitebait/otz' }],
      { url: 'https://otzengine.dev/en/faq/', inLanguage: 'en', dateModified: '2026-12-15' },
    );
    assert.equal(faq['@type'], 'FAQPage');
    assert.equal(faq.mainEntity[0].acceptedAnswer.text, 'https://github.com/bitebait/otz');
    const crumbs = breadcrumbList([{ name: 'Home', item: 'https://otzengine.dev/en/' }]);
    assert.equal(crumbs.itemListElement[0].position, 1);
  });

  it('reads install and migration steps in English, Spanish and Portuguese', () => {
    for (const locale of ['en', 'es', 'pt-br']) {
      const install = guideSteps(locale, 'install');
      const migration = migrationSections(locale);
      assert.ok(install.length >= 5, `${locale} install steps`);
      assert.equal(migration.length, 3, `${locale} migration sections`);
      for (const section of migration) assert.equal(section.steps.length, 5, `${locale} ${section.name}`);
      assert.equal(guideSteps(locale, 'migration').length, 5, `${locale} primary migration steps`);
      assert.equal(faqPages[locale].items.length, 9, `${locale} faq`);
      assert.equal(reproducibleMethod[locale].sections.length >= 3, true, `${locale} method`);
      assert.equal(reproducibleMethod[locale].lead.includes('v0.2.0'), true);
      assert.equal(readFileSync(new URL('./src/data/method.ts', siteRoot), 'utf8').includes('v0.2.0'), false);
      const guide = howTo({
        name: 'Install',
        inLanguage: locale,
        dateModified: '2026-12-15',
        steps: install,
      });
      assert.equal(guide.step[0]['@type'], 'HowToStep');
      assert.equal(guide.step[0].position, 1);
    }
    const joined = (locale) => migrationSections(locale).flatMap((section) => section.steps.map((step) => step.text)).join('\n');
    assert.match(joined('en'), /Run: \.\/otz --check --config config\.lua/);
    assert.match(joined('en'), /and run: \.\\otz\.exe --check --config config\.lua/);
    assert.match(joined('en'), /data with: docker compose -f docker-compose\.local\.yml stop/);
    assert.match(joined('es'), /ejecuta: \.\/otz --check --config config\.lua/i);
    assert.match(joined('es'), /ejecuta: \.\\otz\.exe --check --config config\.lua/i);
    assert.match(joined('es'), /con: docker compose -f docker-compose\.local\.yml stop/);
    assert.match(joined('pt-br'), /execute: \.\/otz --check --config config\.lua/i);
    assert.match(joined('pt-br'), /execute: \.\\otz\.exe --check --config config\.lua/i);
    assert.match(joined('pt-br'), /com: docker compose -f docker-compose\.local\.yml stop/);
  });
});

describe('source dates', () => {
  it('tracks shared copy only on the home page and roadmap, and server files on the directory', () => {
    for (const locale of ['en', 'es', 'pt-br']) {
      const i18n = `src/data/i18n/${locale}.json`;
      assert.ok(sourcesFor(locale, '').includes(i18n));
      assert.ok(sourcesFor(locale, 'roadmap').includes(i18n));
      for (const slug of ['download', 'changelog', 'compare', 'faq', 'servers', 'servers/submit', 'media', 'links', 'about', 'legal']) {
        assert.equal(sourcesFor(locale, slug).includes(i18n), false, `${locale} ${slug}`);
      }
      const servers = sourcesFor(locale, 'servers');
      const catalogFiles = readdirSync(new URL('./src/data/servers', siteRoot))
        .filter((name) => name.endsWith('.json'))
        .sort()
        .map((name) => `src/data/servers/${name}`);
      assert.deepEqual(servers, ['src/data/servers.ts', ...catalogFiles]);
      assert.equal(sourcesFor(locale, 'servers/submit').some((file) => file.startsWith('src/data/servers/')), false);
    }
  });

  it('uses the newest commit date among the requested files', () => {
    const date = latestOf(new URL('..', import.meta.url).pathname, ['src/pages/llms.txt.ts'], '2020-01-01');
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.notEqual(date, '2020-01-01');
  });
});

describe('doc cards', () => {
  it('draws a 1200 by 630 PNG with the doc title', async () => {
    const migratingTitle = 'Migrating from TFS 0.4';
    assert.deepEqual(wrapTitle(migratingTitle), [migratingTitle]);
    const svg = cardSvg({ title: 'Installation', section: 'Get started', locale: 'en' });
    assert.match(svg, /#111317/);
    assert.match(svg, /#00ADD8/);
    assert.match(svg, /Installation/);
    const png = await renderDocCard({ title: 'Instalación', section: 'Empieza aquí', locale: 'es' });
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.ok(png.length > 1000);
  });
});

describe('IndexNow', () => {
  const locs = [
    'https://otzengine.dev/en/',
    'https://otzengine.dev/en/docs/install/',
    'https://otzengine.dev/es/docs/install/',
    'https://otzengine.dev/pt-br/docs/',
  ];

  it('maps a changed English doc to the sitemap URL only', () => {
    assert.deepEqual(urlsForChanges(['src/content/docs/en/install.md'], locs), ['https://otzengine.dev/en/docs/install/']);
    assert.deepEqual(urlsForChanges(['src/content/docs/pt-br/index.md'], locs), ['https://otzengine.dev/pt-br/docs/']);
  });

  it('does not post when the list is empty or dry-run', async () => {
    const fetchImpl = () => { throw new Error('posted'); };
    const sitemapText = locs.map((loc) => `<loc>${loc}</loc>`).join('');
    const dry = await runIndexNow(['--dry-run', '--urls', 'https://otzengine.dev/en/,https://example.com/nope'], {
      sitemapText,
      fetch: fetchImpl,
    });
    assert.deepEqual(dry.urls, ['https://otzengine.dev/en/']);
    const empty = await runIndexNow([], { fetch: fetchImpl });
    assert.equal(empty.count, 0);
  });

  it('posts only the sitemap URLs that changed', async () => {
    let body = '';
    const result = await runIndexNow(['--urls', 'https://otzengine.dev/en/docs/install/,https://example.com/skip'], {
      sitemapText: locs.map((loc) => `<loc>${loc}</loc>`).join(''),
      fetch: async (_url, options) => {
        body = options.body;
        return { ok: true, status: 200 };
      },
    });
    assert.equal(result.status, 200);
    const payload = JSON.parse(body);
    assert.equal(payload.host, 'otzengine.dev');
    assert.equal(payload.keyLocation, 'https://otzengine.dev/966f6d2abffc5a4d48d0bede7e63dd59.txt');
    assert.deepEqual(payload.urlList, ['https://otzengine.dev/en/docs/install/']);
  });
});
