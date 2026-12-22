import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { assertChangelogSync } from '../scripts/sync-docs.mjs';
import {
  assertDocsInlineScripts,
  assertHeaderPolicy,
  injectScriptHashes,
} from '../scripts/cloudflare-headers.mjs';
import { clearMarkdownFaults, markdownFaults, publishedJavascriptHref, visitMarkdown, wrapMarkdownTables } from '../scripts/markdown-guard.mjs';

const headers = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8');
const entry = {
  tag: 'v0.1.0',
  summary: { en: 'Ships the first public build.', es: 'Publica la primera versión.', 'pt-br': 'Publica a primeira versão.' },
};

describe('changelog sync', () => {
  it('names a missing published version and accepts a complete entry', () => {
    assert.throws(
      () => assertChangelogSync({ markdown: '## v0.1.0 — 2026-12-08\n', catalog: { entries: [] } }),
      /Missing changelog entry for v0\.1\.0/,
    );
    assert.throws(
      () => assertChangelogSync({
        markdown: '## v0.1.0 — 2026-12-08\n',
        catalog: { entries: [{ ...entry, summary: { ...entry.summary, es: '  ' } }] },
      }),
      /Missing changelog translation for v0\.1\.0 \(es\)/,
    );
    assert.doesNotThrow(() => assertChangelogSync({
      markdown: '## v1.3-m15\n## v0.1.0 — 2026-12-08\n',
      catalog: { entries: [entry] },
      releaseTag: 'v0.1.0',
      requireRelease: false,
    }));
    assert.throws(
      () => assertChangelogSync({
        markdown: '## v0.2.0\n## v0.1.0\n',
        catalog: { entries: [{ ...entry, tag: 'v0.2.0' }, entry] },
        releaseTag: 'v0.1.0',
        requireRelease: true,
      }),
      /release\.json v0\.1\.0 does not match v0\.2\.0/,
    );
    const catalog = JSON.parse(readFileSync(new URL('../src/data/changelog.json', import.meta.url), 'utf8'));
    const release = JSON.parse(readFileSync(new URL('../src/data/release.json', import.meta.url), 'utf8'));
    assert.doesNotThrow(() => assertChangelogSync({
      markdown: `## ${release.tag} — 2026-12-15\n## v0.1.0 — 2026-12-08\n`,
      catalog,
      releaseTag: release.tag,
      requireRelease: true,
    }));
  });

  it('preserves stable #v0-2-0 changelog anchors in ChangelogList', () => {
    const component = readFileSync(new URL('../src/components/ChangelogList.astro', import.meta.url), 'utf8');
    assert.match(component, /const anchor = \(tag: string\) => tag\.replaceAll\('\.', '-'\);/);
    assert.match(component, /id=\{anchor\(entry\.tag\)\}/);
    assert.match(component, /href=\{`#\$\{anchor\(entry\.tag\)\}`\}/);
    assert.equal('v0.2.0'.replaceAll('.', '-'), 'v0-2-0');
  });
});

describe('headers and markdown', () => {
  it('keeps the site policy local and allows the challenge only on submit pages', () => {
    assert.doesNotThrow(() => assertHeaderPolicy(headers));
    assert.throws(() => injectScriptHashes(headers, new Set()));
    const hashed = injectScriptHashes(headers, new Set(["'sha256-abc'"]));
    assert.doesNotThrow(() => assertHeaderPolicy(hashed));
    const lines = hashed.split('\n').filter((line) => line.includes('script-src '));
    assert.ok(lines.length >= 4);
    assert.equal(lines.every((line) => line.includes("'sha256-abc'")), true);
    assert.equal(lines[0].includes('challenges.cloudflare.com'), false);
    for (const path of ['/en/servers/submit/', '/es/servers/submit/', '/pt-br/servers/submit/']) {
      assert.match(headers, new RegExp(`${path.replaceAll('/', '\\/')}\\n  ! Content-Security-Policy\\n  Content-Security-Policy:`));
    }
    const joined = headers.replaceAll('\n  ! Content-Security-Policy', '');
    assert.throws(() => assertHeaderPolicy(joined), /must replace the site-wide policy/);
    assert.throws(
      () => assertHeaderPolicy(headers.replace("connect-src 'self' https://cloudflareinsights.com", "connect-src 'self' https://evil.example")),
      /must stay on this site or Cloudflare Web Analytics/,
    );
  });

  it('refuses raw active markdown and published javascript links', () => {
    clearMarkdownFaults();
    const link = { type: 'element', tagName: 'a', properties: { href: 'https://otzengine.dev' }, children: [] };
    visitMarkdown({ type: 'root', children: [{ type: 'text', value: 'HTML is fine' }, link] });
    assert.match(link.properties.rel, /noopener/);
    assert.match(link.properties.rel, /noreferrer/);
    assert.throws(() => visitMarkdown({ type: 'raw', value: '<script>alert(1)</script>' }), /raw active content/);
    assert.throws(() => visitMarkdown({ type: 'raw', value: '<a href="/" onclick="alert(1)">x</a>' }), /raw active content/);
    assert.throws(() => visitMarkdown({ type: 'element', tagName: 'a', properties: { href: 'javascript:alert(1)' }, children: [] }), /javascript URL/);
    assert.equal(markdownFaults().length >= 3, true);
    assert.equal(publishedJavascriptHref('<a href="javascript:alert(1)">x</a>'), true);
    assert.equal(publishedJavascriptHref('<a href="java&#x73;cript:alert(1)">x</a>'), true);
    assert.equal(publishedJavascriptHref('<a href="java&#9;script:alert(3)">x</a>'), true);
    assert.equal(publishedJavascriptHref('<a href="java&#10;script:alert(1)">x</a>'), true);
    assert.equal(publishedJavascriptHref('<a href="java&#13;script:alert(1)">x</a>'), true);
    assert.equal(publishedJavascriptHref('<a href=javascript:alert(1)>x</a>'), true);
    assert.equal(publishedJavascriptHref('<button formaction="javascript:alert(1)">x</button>'), true);
    assert.equal(publishedJavascriptHref('<form action=javascript:alert(1)></form>'), true);
    assert.equal(publishedJavascriptHref('<img src="javascript:alert(1)">'), true);
    assert.equal(publishedJavascriptHref('<use xlink:href="javascript:alert(1)"/>'), true);
    assert.equal(publishedJavascriptHref('<a href="https://otzengine.dev">x</a>'), false);
    assert.equal(publishedJavascriptHref('<a href="https://otzengine.dev/javascript:alert">x</a>'), false);
    assert.throws(() => visitMarkdown({ type: 'raw', value: '<iframe src="https://evil.example"></iframe>' }), /raw active content/);
    assert.throws(() => visitMarkdown({ type: 'raw', value: '<object data="https://evil.example"></object>' }), /raw active content/);
    assert.throws(() => visitMarkdown({ type: 'raw', value: '<embed src="https://evil.example">' }), /raw active content/);
    assert.throws(() => visitMarkdown({ type: 'raw', value: '<a href="java&#x73;cript:alert(1)">x</a>' }), /raw active content/);
    assert.throws(() => visitMarkdown({ type: 'raw', value: '<a href="java&#9;script:alert(3)">x</a>' }), /raw active content/);
    assert.throws(() => visitMarkdown({ type: 'element', tagName: 'a', properties: { href: 'java&#9;script:alert(1)' }, children: [] }), /javascript URL/);
    assert.throws(() => visitMarkdown({ type: 'element', tagName: 'a', properties: { href: 'java&#115;cript:alert(1)' }, children: [] }), /javascript URL/);
    assert.doesNotThrow(() => visitMarkdown({ type: 'raw', value: '<p>See the iframe note.</p>' }));
    const docs = '<div class="sl-markdown-content"><script>alert(1)</script></div>';
    assert.throws(() => assertDocsInlineScripts(docs, 'en/docs/security/index.html'), /Unauthorized inline script/);
    assert.doesNotThrow(() => assertDocsInlineScripts('<div class="sl-markdown-content"><p>Ready</p></div><script>gate()</script>'));
  });

  it('keeps markdown tables from crushing words', () => {
    const docs = readFileSync(new URL('../src/styles/docs.css', import.meta.url), 'utf8');
    const global = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
    assert.equal(/overflow-wrap:\s*anywhere/.test(docs), false);
    assert.equal(/overflow-wrap:\s*anywhere/.test(global), false);
    const table = (label) => ({
      type: 'element',
      tagName: 'table',
      properties: {},
      children: [{
        type: 'element',
        tagName: 'thead',
        children: [{
          type: 'element',
          tagName: 'tr',
          children: [{ type: 'element', tagName: 'th', properties: {}, children: [{ type: 'text', value: label }] }],
        }],
      }],
    });
    const tree = { type: 'root', children: [table('#'), table('Recurso')] };
    wrapMarkdownTables(tree);
    assert.equal(tree.children.length, 2);
    for (const wrap of tree.children) {
      assert.equal(wrap.tagName, 'div');
      assert.deepEqual(wrap.properties.className, ['md-table-wrap']);
      assert.equal(wrap.properties.role, 'region');
      assert.equal(wrap.properties.tabIndex, 0);
      assert.equal(wrap.children[0].tagName, 'table');
    }
    assert.equal(tree.children[0].children[0].properties.dataIndexCol, 'true');
    assert.equal(tree.children[1].children[0].properties.dataIndexCol, 'false');
    wrapMarkdownTables(tree);
    assert.equal(tree.children[0].tagName, 'div');
    assert.equal(tree.children[0].children.length, 1);
  });
});

describe('root page for crawlers', () => {
  it('serves real English copy and JSON-LD on / without JavaScript', () => {
    const page = readFileSync(new URL('../src/pages/index.astro', import.meta.url), 'utf8');
    const gate = readFileSync(new URL('../src/layouts/Base.astro', import.meta.url), 'utf8');
    const en = JSON.parse(readFileSync(new URL('../src/data/i18n/en.json', import.meta.url), 'utf8'));
    assert.equal(page.includes('Choose your language.'), false);
    assert.match(page, /copy\.meta\.Landing/);
    assert.match(page, /'@type': 'WebSite'/);
    assert.match(page, /'@type': 'SoftwareApplication'/);
    assert.match(page, /softwareVersion: releaseTag/);
    assert.match(page, /from '\.\.\/data\/ui'/);
    assert.match(page, /from '\.\.\/config'/);
    assert.match(page, /from '\.\.\/lib\/release'/);
    assert.match(page, /plain gate/);
    assert.match(page, /home\.compat\.items/);
    assert.match(page, /home\.pains\.items/);
    assert.equal(en.home.pains.items.length >= 6, true);
    assert.match(page, /copy\.features/);
    assert.match(page, /GPL-3\.0-or-later/);
    const retiredExport = 'official' + 'S' + 'erver';
    const retiredHost = ['test', 'otzengine.dev'].join('.');
    assert.equal(page.includes(retiredExport), false);
    assert.equal(page.includes(retiredHost), false);
    assert.match(page, /pathFor\('en', 'docs'\)/);
    assert.match(page, /pathFor\('en', 'compare'\)/);
    assert.match(page, /pathFor\('en', 'download'\)/);
    assert.match(page, /pathFor\('en', 'servers'\)/);
    assert.match(page, /'\/llms\.txt'/);
    assert.match(page, /\[engine, 'GitHub'\]/);
    assert.equal(/<script/i.test(page), false);
    assert.match(gate, /localStorage\.getItem\('otz-language'\)/);
    assert.match(gate, /navigator\.language/);
    assert.match(gate, /type="application\/ld\+json"/);
    assert.equal(Array.isArray(en.meta.Landing) && en.meta.Landing.length === 2, true);
    assert.equal(en.meta.Landing.some((line) => /choose your language/i.test(line)), false);
    const facts = JSON.stringify(en.home.compat) + JSON.stringify(en.features);
    for (const fact of ['r3749', 'r3973', 'SQLite', 'MySQL', 'MariaDB', 'MyAAC', 'Znote', 'Gesior2012', 'go build']) {
      assert.match(facts, new RegExp(fact));
    }
  });
});

describe('docs menu after Starlight 0.43', () => {
  it('opens the mobile sidebar with the popover API and restores the desktop gutter', () => {
    const nav = readFileSync(new URL('../src/components/docs/MobileNavigation.astro', import.meta.url), 'utf8');
    const docs = readFileSync(new URL('../src/styles/docs.css', import.meta.url), 'utf8');
    assert.match(nav, /togglePopover|popovertarget/);
    assert.match(docs, /#starlight__sidebar:popover-open/);
    assert.match(docs, /#starlight__sidebar\s*\{\s*scrollbar-gutter:\s*auto/);
  });
});
