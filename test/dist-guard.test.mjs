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
const pendingMarker = '{' + '{PENDING_EXAMPLE:boot}' + '}';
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
  unclosed = false,
  title = '',
  mark = '',
} = {}) {
  const sidebar = popover === 'spaced'
    ? '<sl-sidebar-pane popover id = "starlight__sidebar"></sl-sidebar-pane>'
    : popover === 'title'
      ? '<sl-sidebar-pane id="starlight__sidebar" title="a popover"></sl-sidebar-pane>'
      : popover === 'decoy'
        ? '<div data-id="starlight__sidebar" title="a popover" popovertarget="starlight__sidebar"></div>'
        : popover
          ? '<sl-sidebar-pane popover id="starlight__sidebar"></sl-sidebar-pane>'
          : '<sl-sidebar-pane id="starlight__sidebar"></sl-sidebar-pane>';
  const rates = '<table><tr><td>Rates</td></tr></table>';
  const tableHtml = table === 'bare'
    ? rates
    : table === 'after-wrap'
      ? `<div class="md-table-wrap">${rates}</div>${rates}`
      : `<div class="md-table-wrap"><div>${rates}</div></div>`;
  const pendingText = pending === 'spaced'
    ? '{' + '{ \n PENDING_EXAMPLE:boot }' + '}'
    : pendingMarker;
  const sample = leaked
    ? `<p>Draft ${marker} left in the page.</p>`
    : pending
      ? `<code>${pendingText}</code><pre><code>${pendingText}</code></pre>`
      : `<code>${marker}</code><pre><code>${'{' + '{draft\nprice}' + '}'}</code></pre>`;
  const json = jsonLd ? `<script type="application/ld+json">{"name":"${marker}"}</script>` : '';
  const click = handler === 'script'
    ? '<script onclick="go()"></script>'
    : handler === 'glued'
      ? '<a href="x"onclick="alert(1)">x</a>'
      : handler === 'slash'
        ? '<img/onerror=alert(1)>'
        : handler === 'gt'
          ? '<img alt="a>b" onerror="alert(1)">'
          : handler === 'value'
            ? '<img alt="onerror=alert(1)">'
            : handler
              ? '<button onclick="go()">Go</button>'
              : '<p>onclick is only a word here</p>';
  const embedded = embeddedHandlers
    ? `<script>var sample = '<button onclick="go()">';</script><style>.x{content:"<i onclick=go()>"}</style>`
    : '';
  const region = `<div class="sl-markdown-content">${tableHtml}${sample}${json}${unclosed ? '' : '</div>'}`;
  return `<!doctype html><html><head><title>${title}</title></head><body>${mark}${sidebar}${click}${embedded}<a href="${href}">site</a>${region}<script>${scriptBody}</script><table><tr><td>outside</td></tr></table></body></html>`;
}

async function tree(options = {}) {
  const dir = await mkdtemp(path.join(tmpdir(), 'dist-guard-'));
  dirs.push(dir);
  if (options.empty) return dir;
  const html = options.html || docsPage();
  if (options.docs !== false) {
    await mkdir(path.join(dir, 'en', 'docs'), { recursive: true });
    await writeFile(path.join(dir, 'en', 'docs', 'index.html'), html);
  }
  if (options.page !== false) {
    await writeFile(path.join(dir, 'index.html'), '<!doctype html><html><body><table><tr><td>outside</td></tr></table></body></html>');
  }
  await writeFile(path.join(dir, 'notes.txt'), 'Plain notes without a template marker.');
  if (options.svg) {
    await mkdir(path.join(dir, 'media'), { recursive: true });
    await writeFile(path.join(dir, 'media', 'zz-probe.svg'), options.svg);
  }
  if (options.json) {
    await writeFile(path.join(dir, 'catalog.json'), options.json);
  }
  if (options.skipHeaders) return dir;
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

  it('rejects a javascript scheme split by a tab', async () => {
    const dir = await tree({ html: docsPage({ href: 'java&#9;script:alert(3)' }) });
    await assert.rejects(() => guardDist(dir), /published page includes a javascript URL/);
  });

  it('rejects an unquoted javascript URL', async () => {
    const html = docsPage().replace('<a href="https://otzengine.dev">site</a>', '<a href=javascript:alert(1)>site</a>');
    const dir = await tree({ html });
    await assert.rejects(() => guardDist(dir), /published page includes a javascript URL/);
  });

  it('rejects a javascript form action', async () => {
    const html = docsPage().replace(
      '<a href="https://otzengine.dev">site</a>',
      '<form action="/stay"><button formaction="javascript:alert(1)">site</button></form>',
    );
    const dir = await tree({ html });
    await assert.rejects(() => guardDist(dir), /published page includes a javascript URL/);
  });

  it('rejects a placeholder split across lines', async () => {
    const probe = '{' + '{draft\nprice}' + '}';
    const dir = await tree({ html: docsPage().replace('</body>', `<p>Probe four ${probe} here.</p></body>`) });
    await assert.rejects(() => guardDist(dir), /published file includes a draft placeholder/);
  });

  it('rejects a pending placeholder with space inside code', async () => {
    const dir = await tree({ html: docsPage({ pending: 'spaced' }) });
    await assert.rejects(() => guardDist(dir), /published file includes a draft placeholder/);
  });

  it('rejects a javascript URL in an svg', async () => {
    const dir = await tree({
      svg: '<svg xmlns="http://www.w3.org/2000/svg"><a href="java&#9;script:alert(1)">x</a></svg>',
    });
    await assert.rejects(() => guardDist(dir), /published page includes a javascript URL/);
  });

  it('rejects an inline handler in an svg', async () => {
    const dir = await tree({
      svg: '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>',
    });
    await assert.rejects(() => guardDist(dir), /published page includes an inline event handler/);
  });

  it('rejects a draft placeholder in json', async () => {
    const secret = '{' + '{secret}' + '}';
    const dir = await tree({ json: `{"note":"${secret}"}\n` });
    await assert.rejects(() => guardDist(dir), /published file includes a draft placeholder/);
  });

  it('rejects a handler glued to the previous quoted value', async () => {
    const dir = await tree({ html: docsPage({ handler: 'glued' }) });
    await assert.rejects(() => guardDist(dir), /published page includes an inline event handler/);
  });

  it('rejects a handler after a slash in the tag', async () => {
    const dir = await tree({ html: docsPage({ handler: 'slash' }) });
    await assert.rejects(() => guardDist(dir), /published page includes an inline event handler/);
  });

  it('rejects a handler after a quoted value that contains >', async () => {
    const dir = await tree({ html: docsPage({ handler: 'gt' }) });
    await assert.rejects(() => guardDist(dir), /published page includes an inline event handler/);
  });

  it('accepts handler text stored in an attribute value', async () => {
    const result = await guardDist(await tree({ html: docsPage({ handler: 'value' }) }));
    assert.equal(result.docs, 1);
  });

  it('accepts a popover attribute when id has spaces around the equals sign', async () => {
    const result = await guardDist(await tree({ html: docsPage({ popover: 'spaced' }) }));
    assert.equal(result.docs, 1);
  });

  it('rejects a sidebar whose title only contains the word popover', async () => {
    const dir = await tree({ html: docsPage({ popover: 'title' }) });
    await assert.rejects(() => guardDist(dir), /docs sidebar is missing the popover attribute/);
  });

  it('rejects a decoy id and popover target', async () => {
    const dir = await tree({ html: docsPage({ popover: 'decoy' }) });
    await assert.rejects(() => guardDist(dir), /docs sidebar is missing the popover attribute/);
  });

  it('rejects a bare table inside an unclosed markdown region', async () => {
    const dir = await tree({ html: docsPage({ table: 'bare', unclosed: true }) });
    await assert.rejects(() => guardDist(dir), /markdown table is outside its scroll container/);
  });

  it('rejects a submit policy line that drops an inline script hash', async () => {
    const dir = await tree({
      headers: (source) => source.split('\n').map((line) => {
        if (!/(?:^|\s)script-src /.test(line) || !line.includes('challenges.cloudflare.com')) return line;
        return line.replace(/ 'sha256-[^']+'/g, '');
      }).join('\n'),
    });
    await assert.rejects(() => guardDist(dir), /missing an inline script hash/);
  });

  it('rejects unsafe-inline in the built header policy', async () => {
    const dir = await tree({
      headers: (source) => source.replaceAll('script-src ', "script-src 'unsafe-inline' "),
    });
    await assert.rejects(() => guardDist(dir), /script-src must not allow unsafe-inline/);
  });

  it('rejects a build without security headers', async () => {
    const dir = await tree({ skipHeaders: true });
    await assert.rejects(() => guardDist(dir), /security headers are missing/);
  });

  it('rejects a build without docs pages', async () => {
    const dir = await tree({ docs: false });
    await assert.rejects(() => guardDist(dir), /built docs pages are missing/);
  });

  it('rejects an empty build', async () => {
    const dir = await tree({ empty: true });
    await assert.rejects(() => guardDist(dir), /built pages are missing/);
  });

  it('rejects a run over options.maxMs', async () => {
    const dir = await tree();
    await assert.rejects(() => guardDist(dir, { maxMs: -1 }), /dist guard exceeded -1ms/);
  });

  it('rejects a pipe between the page title and OTZ', async () => {
    const dir = await tree({ html: docsPage({ title: 'config.lua Reference | OTZ' }) });
    await assert.rejects(() => guardDist(dir), /published page uses a pipe title delimiter/);
  });

  it('accepts a middle-dot title delimiter', async () => {
    const result = await guardDist(await tree({ html: docsPage({ title: 'config.lua Reference · OTZ' }) }));
    assert.equal(result.docs, 1);
  });

  it('rejects an external arrow without the text variation selector', async () => {
    const dir = await tree({ html: docsPage({ mark: '<span>\u2197</span>' }) });
    await assert.rejects(() => guardDist(dir), /published page includes a bare external arrow/);
  });

  it('rejects a numeric-entity external arrow without the text variation selector', async () => {
    const dir = await tree({ html: docsPage({ mark: '<span>&#x2197;</span>' }) });
    await assert.rejects(() => guardDist(dir), /published page includes a bare external arrow/);
  });

  it('accepts an external arrow with the text variation selector', async () => {
    const result = await guardDist(await tree({ html: docsPage({ mark: '<span>\u2197\uFE0E</span>&#x2197;&#xFE0E;' }) }));
    assert.equal(result.docs, 1);
  });

  it('rejects a stale overlapping login claim', async () => {
    const dir = await tree({ html: docsPage({ mark: '<p>overlapping login</p>' }) });
    await assert.rejects(() => guardDist(dir), /stale login lockout claim/);
  });

  it('rejects a stale Spanish overlapping login claim', async () => {
    const dir = await tree({ html: docsPage({ mark: '<p>inicios de sesi&#243;n solapados</p>' }) });
    await assert.rejects(() => guardDist(dir), /stale login lockout claim/);
  });

  it('rejects a stale stacked login claim', async () => {
    const dir = await tree({ html: docsPage({ mark: '<p>intentos de login superpuestos</p>' }) });
    await assert.rejects(() => guardDist(dir), /stale login lockout claim/);
  });

  it('rejects a stale Portuguese overlapping login claim', async () => {
    const dir = await tree({ html: docsPage({ mark: '<p>logins sobrepostos</p>' }) });
    await assert.rejects(() => guardDist(dir), /stale login lockout claim/);
  });

  it('rejects a stale Portuguese repeated login claim', async () => {
    const dir = await tree({ html: docsPage({ mark: '<p>tentativas de login sobrepostas</p>' }) });
    await assert.rejects(() => guardDist(dir), /stale login lockout claim/);
  });

  it('rejects a stale English bind address claim', async () => {
    const dir = await tree({ html: docsPage({ mark: '<p>binds only to the address set in ip</p>' }) });
    await assert.rejects(() => guardDist(dir), /stale bind address claim/);
  });

  it('rejects a stale Portuguese bind address claim', async () => {
    const dir = await tree({ html: docsPage({ mark: '<p>aceita conexões apenas no endereço configurado em ip</p>' }) });
    await assert.rejects(() => guardDist(dir), /stale bind address claim/);
  });

  it('rejects a stale Spanish bind address claim', async () => {
    const dir = await tree({ html: docsPage({ mark: '<p>escucha solo en la dirección ip</p>' }) });
    await assert.rejects(() => guardDist(dir), /stale bind address claim/);
  });

  it('rejects a stale extras line', async () => {
    const dir = await tree({ html: docsPage({ mark: '<p>Extras: Cast, Anti-exploit</p>' }) });
    await assert.rejects(() => guardDist(dir), /stale extras line/);
  });

  it('rejects a stale extras line split across terminal spans', async () => {
    const mark = '<div role="tabpanel"><span class="row" data-kind="line"><span class="k">Extras:</span><span class="line"> Cast, Anti-exploit</span></span></div>';
    const dir = await tree({ html: docsPage({ mark }) });
    await assert.rejects(() => guardDist(dir), /stale extras line/);
  });

  it('rejects loopback listen text in a tab that lacks the force command', async () => {
    const mark = '<div role="tabpanel">TFS_FORCE_LOOPBACK=1 ./otz</div><div role="tabpanel">Listening: 127.0.0.1:7171</div>';
    const dir = await tree({ html: docsPage({ mark }) });
    await assert.rejects(() => guardDist(dir), /loopback listen without TFS_FORCE_LOOPBACK=1 \.\/otz in the same tab/);
  });

  it('rejects loopback listen spans when the typed command is only ./otz', async () => {
    const mark = '<div id="term-panel-native" role="tabpanel" data-panel="native"><pre><code><span class="row" data-phase="boot" data-kind="type" data-cps="65" data-text="./otz"><span class="prompt">$ </span><span class="typed">./otz</span></span><span class="row" data-phase="online" data-kind="line"><span class="k">Listening:</span><span class="line"> 127.0.0.1:7171, 127.0.0.1:7172</span></span></code></pre></div><div id="term-panel-docker" role="tabpanel" data-panel="docker"><span class="k">Extras:</span><span class="line"> Cast</span></div>';
    const dir = await tree({ html: docsPage({ mark }) });
    await assert.rejects(() => guardDist(dir), /loopback listen without TFS_FORCE_LOOPBACK=1 \.\/otz in the same tab/);
  });

  it('accepts loopback listen text beside the force command in the same tab', async () => {
    const mark = '<div role="tabpanel">TFS_FORCE_LOOPBACK=1 ./otz Listening: 127.0.0.1:7171, 127.0.0.1:7172</div><div role="tabpanel">Extras: Cast</div>';
    const result = await guardDist(await tree({ html: docsPage({ mark }) }));
    assert.equal(result.docs, 1);
  });

  it('accepts terminal spans that keep the force command beside the listen line', async () => {
    const mark = '<div id="term-panel-native" role="tabpanel" data-panel="native"><pre><code><span class="row" data-phase="boot" data-kind="type" data-cps="65" data-text="TFS_FORCE_LOOPBACK=1 ./otz"><span class="prompt">$ </span><span class="typed">TFS_FORCE_LOOPBACK=1 ./otz</span></span><span class="row" data-phase="online" data-kind="line"><span class="k">Listening:</span><span class="line"> 127.0.0.1:7171, 127.0.0.1:7172</span></span><span class="row" data-kind="line"><span class="k">Extras:</span><span class="line"> Cast</span></span></code></pre></div><div id="term-panel-docker" role="tabpanel" data-panel="docker"><span class="pfx">otz-1 |</span><span class="k">Extras:</span><span class="line"> Cast</span></div>';
    const result = await guardDist(await tree({ html: docsPage({ mark }) }));
    assert.equal(result.docs, 1);
  });

  it('accepts a static svg and json file', async () => {
    const result = await guardDist(await tree({
      svg: '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><use xlink:href="#mark"/></svg>',
      json: '{"ok":true}\n',
    }));
    assert.equal(result.docs, 1);
  });

  it('rejects origin defect claims in English, Spanish and Portuguese', async () => {
    const phrases = [
      'inherited fixes',
      'inherited tfs 0.4 fixes',
      'correcciones heredadas',
      'corre&#231;&#245;es herdadas',
      'what failed in tfs 0.4',
      'qu&#233; fallaba en tfs 0.4',
      'o que falhava no tfs 0.4',
      'bugs from tfs 0.4',
      'bug in tfs 0.4',
      'fallos clásicos de seguridad de TFS 0.4',
      'falhas clássicas de estabilidade do TFS 0.4',
      'long-standing 8.60 bugs',
      'fallos clásicos del ecosistema 8.60',
      'bugs antigos do ecossistema 8.60',
      'closes known dupes',
      'cierra dupes conocidos',
      'fecha dupes conhecidos',
      'known economy dupes',
      'dupes conocidos de economía',
      'dupes conhecidos na economia',
      'fixes that come built in',
      'correcciones que vienen incluidas',
      'correções que vêm junto',
      'fixes bugs from tfs 0.4',
      'corrige defeitos do tfs 0.4',
      'resuelve fallos del tfs 0.4',
      'soluciona fallos de c++',
      'corrige errores de TFS 0.4',
      'corrige erros do TFS 0.4',
      'fixes issues in TFS 0.4',
      'fixes errors in TFS 0.4',
      'fixes problems in C++',
      'corrige problemas do TFS 0.4',
      'bugs do TFS 0.4',
      'errores del TFS 0.4',
      'falhas do TFS 0.4',
      'known TFS 0.4 bugs',
      "TFS 0.4's issues",
      'c++ defects',
      'OTZ closes classic bugs\nfrom TFS 0.4',
      'corrige errores\nde TFS 0.4',
    ];
    for (const phrase of phrases) {
      const dir = await tree({ html: docsPage({ mark: `<p>${phrase}</p>` }) });
      await assert.rejects(() => guardDist(dir), /origin defect fix/);
    }
  });

  it('accepts neutral safeguard wording in English, Spanish and Portuguese', async () => {
    const mark = [
      'built-in safeguards',
      'protecciones integradas',
      'proteções integradas',
      'intentional behavior differences',
      'diferencias intencionales de comportamiento',
      'diferenças intencionais de comportamento',
      'OTZ preserves 8.60 gameplay while focusing on security, atomic persistence, and runtime stability.',
      'Handles /attr, /reload mods and /reload all cleanly.',
      'corrige el foco de NPC al salir.',
      'Fixes Server list statusTimeout',
      'compatible with TFS 0.4 r3777',
      'fallos clásicos. TFS 0.4 stays compatible.',
      'falhas clássicas. O TFS 0.4 continua compatível.',
      `fallos clásicos ${'nota '.repeat(30)}TFS 0.4`,
      `falhas clássicas ${'nota '.repeat(30)}TFS 0.4`,
    ].map((line) => `<p>${line}</p>`).join('');
    const result = await guardDist(await tree({ html: docsPage({ mark }) }));
    assert.equal(result.docs, 1);
  });
});
