import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { injectScriptHashes, scriptHashes } from '../scripts/cloudflare-headers.mjs';
import { guardDist } from '../scripts/dist-guard.mjs';

const baseHeaders = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8');
const marker = '{' + '{example}' + '}';
const pendingMarker = '{' + '{PENDING_V020_BENCHMARK:boot}' + '}';
const scriptBody = 'document.documentElement.dataset.ready="1"';
const dirs = [];

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

function docsPage({
  popover = true,
  table = 'wrapped',
  href = 'https://otzengine.dev',
  handler = false,
  leaked = false,
  pending = false,
  jsonLd = false,
  embeddedHandlers = false,
} = {}) {
  const sidebar = popover
    ? '<sl-sidebar-pane popover id="starlight__sidebar"></sl-sidebar-pane>'
    : '<sl-sidebar-pane id="starlight__sidebar"></sl-sidebar-pane>';
  const rates = '<table><tr><td>Rates</td></tr></table>';
  const tableHtml = table === 'bare'
    ? rates
    : table === 'after-wrap'
      ? `<div class="md-table-wrap">${rates}</div>${rates}`
      : `<div class="md-table-wrap"><div>${rates}</div></div>`;
  const sample = leaked
    ? `<p>Draft ${marker} left in the page.</p>`
    : pending
      ? `<code>${pendingMarker}</code><pre><code>${pendingMarker}</code></pre>`
      : `<code>${marker}</code><pre><code>${marker}</code></pre>`;
  const json = jsonLd ? `<script type="application/ld+json">{"name":"${marker}"}</script>` : '';
  const click = handler === 'script'
    ? '<script onclick="go()"></script>'
    : handler
      ? '<button onclick="go()">Go</button>'
      : '<p>onclick is only a word here</p>';
  const embedded = embeddedHandlers
    ? `<script>var sample = '<button onclick="go()">';</script><style>.x{content:"<i onclick=go()>"}</style>`
    : '';
  return `<!doctype html><html><body>${sidebar}${click}${embedded}<a href="${href}">site</a><div class="sl-markdown-content">${tableHtml}${sample}${json}</div><script>${scriptBody}</script><table><tr><td>outside</td></tr></table></body></html>`;
}

async function tree(options = {}) {
  const dir = await mkdtemp(path.join(tmpdir(), 'dist-guard-'));
  dirs.push(dir);
  const html = options.html || docsPage();
  await mkdir(path.join(dir, 'en', 'docs'), { recursive: true });
  await writeFile(path.join(dir, 'en', 'docs', 'index.html'), html);
  await writeFile(path.join(dir, 'index.html'), '<!doctype html><html><body><table><tr><td>outside</td></tr></table></body></html>');
  await writeFile(path.join(dir, 'notes.txt'), 'Plain notes without a template marker.');
  const hashes = new Set([...scriptHashes(html)]);
  const headers = options.headers
    ? options.headers(injectScriptHashes(baseHeaders, hashes), hashes)
    : injectScriptHashes(baseHeaders, hashes);
  await writeFile(path.join(dir, '_headers'), headers);
  return dir;
}

describe('built site guard', () => {
  it('accepts docs popover, wrapped tables, code samples, and matching header hashes', async () => {
    const result = await guardDist(await tree());
    assert.equal(result.docs, 1);
    assert.equal(result.hashes, 1);
    assert.ok(result.ms < 2000);
  });

  it('rejects a docs sidebar without the popover attribute', async () => {
    const dir = await tree({ html: docsPage({ popover: false }) });
    await assert.rejects(() => guardDist(dir), /docs sidebar is missing the popover attribute/);
  });

  it('rejects a markdown table outside its scroll container', async () => {
    const dir = await tree({ html: docsPage({ table: 'bare' }) });
    await assert.rejects(() => guardDist(dir), /markdown table is outside its scroll container/);
  });

  it('rejects a markdown table after a closed wrap', async () => {
    const dir = await tree({ html: docsPage({ table: 'after-wrap' }) });
    await assert.rejects(() => guardDist(dir), /markdown table is outside its scroll container/);
  });

  it('rejects a javascript URL', async () => {
    const dir = await tree({ html: docsPage({ href: 'javascript:alert(1)' }) });
    await assert.rejects(() => guardDist(dir), /published page includes a javascript URL/);
  });

  it('rejects an inline event handler', async () => {
    const dir = await tree({ html: docsPage({ handler: true }) });
    await assert.rejects(() => guardDist(dir), /published page includes an inline event handler/);
  });

  it('accepts handler text inside script and style bodies', async () => {
    const result = await guardDist(await tree({ html: docsPage({ embeddedHandlers: true }) }));
    assert.equal(result.docs, 1);
  });

  it('rejects an inline event handler on a script tag', async () => {
    const dir = await tree({ html: docsPage({ handler: 'script' }) });
    await assert.rejects(() => guardDist(dir), /published page includes an inline event handler/);
  });

  it('rejects a draft placeholder outside code samples', async () => {
    const dir = await tree({ html: docsPage({ leaked: true }) });
    await assert.rejects(() => guardDist(dir), /published file includes a draft placeholder/);
  });

  it('rejects a pending placeholder inside a code sample', async () => {
    const dir = await tree({ html: docsPage({ pending: true }) });
    await assert.rejects(() => guardDist(dir), /published file includes a draft placeholder/);
  });

  it('rejects a draft placeholder inside JSON-LD', async () => {
    const dir = await tree({ html: docsPage({ jsonLd: true }) });
    await assert.rejects(() => guardDist(dir), /published file includes a draft placeholder/);
  });

  it('rejects a header hash that no page uses', async () => {
    const dir = await tree({
      headers: (source) => source.replaceAll('script-src ', "script-src 'sha256-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa=' "),
    });
    await assert.rejects(() => guardDist(dir), /lists an inline script hash that no page uses/);
  });

  it('rejects a page hash missing from the header policy', async () => {
    const dir = await tree({ headers: () => baseHeaders });
    await assert.rejects(() => guardDist(dir), /missing an inline script hash/);
  });

  it('rejects an inline script hash over the budget', async () => {
    const dir = await tree();
    await assert.rejects(() => guardDist(dir, { maxInlineScriptHashes: 0 }), /inline script hash budget exceeded: 1 > 0/);
  });
});
