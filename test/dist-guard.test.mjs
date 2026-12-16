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
const scriptBody = 'document.documentElement.dataset.ready="1"';
const dirs = [];

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

function docsPage({ popover = true, table = 'wrapped', href = 'https://otzengine.dev', handler = false, leaked = false } = {}) {
  const sidebar = popover
    ? '<sl-sidebar-pane popover id="starlight__sidebar"></sl-sidebar-pane>'
    : '<sl-sidebar-pane id="starlight__sidebar"></sl-sidebar-pane>';
  const tableHtml = table === 'bare'
    ? '<table><tr><td>Rates</td></tr></table>'
    : '<div class="md-table-wrap"><table><tr><td>Rates</td></tr></table></div>';
  const sample = leaked
    ? `<p>Draft ${marker} left in the page.</p>`
    : `<code>${marker}</code><pre><code>${marker}</code></pre><script type="application/ld+json">{"name":"${marker}"}</script>`;
  const click = handler ? '<button onclick="go()">Go</button>' : '<p>onclick is only a word here</p>';
  return `<!doctype html><html><body>${sidebar}${click}<a href="${href}">site</a><div class="sl-markdown-content">${tableHtml}${sample}</div><script>${scriptBody}</script><table><tr><td>outside</td></tr></table></body></html>`;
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

  it('rejects a javascript URL', async () => {
    const dir = await tree({ html: docsPage({ href: 'javascript:alert(1)' }) });
    await assert.rejects(() => guardDist(dir), /published page includes a javascript URL/);
  });

  it('rejects an inline event handler', async () => {
    const dir = await tree({ html: docsPage({ handler: true }) });
    await assert.rejects(() => guardDist(dir), /published page includes an inline event handler/);
  });

  it('rejects a draft placeholder outside code and JSON-LD', async () => {
    const dir = await tree({ html: docsPage({ leaked: true }) });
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
