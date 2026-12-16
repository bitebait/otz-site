import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, describe, it } from 'node:test';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { onRequest } from '../functions/api/submit-server.ts';
import { buildCommunityServer, publicURL, sanitizeNote } from '../src/lib/server-validation.ts';

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

const schema = addFormats(new Ajv({ allErrors: true })).compile(
  JSON.parse(readFileSync(new URL('../src/data/servers.schema.json', import.meta.url), 'utf8')),
);
const env = {
  GITHUB_SUBMISSION_TOKEN: 'github-token-value',
  TURNSTILE_SECRET_KEY: 'turnstile-secret-value',
};
const valid = {
  name: 'Amber Ot',
  url: 'https://amber.example.com',
  region: 'EU',
  style: 'PvP',
  rates: 'exp x5',
  otz_version: 'v0.1.0',
  languages: ['en'],
  locale: 'en',
  description: 'A small community server in São Paulo for weekend play.',
  consent: true,
  turnstile_token: 'token-ok',
  verification_note: 'thanks @maintainer for the `fix` <ok>\nCloses #12\nSee [x](https://evil.example/a.png)',
  contact: 'https://contact.example.com/about',
};

function assertSecurityHeaders(response) {
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin');
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(response.headers.get('content-security-policy'), "default-src 'none'; frame-ancestors 'none'");
}

function jsonResponse(status, body) {
  return new Response(body == null ? '' : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function encode(value) {
  return Buffer.from(value, 'utf8').toString('base64');
}

function mockFetch(handler) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const href = String(url);
    const method = String(init.method || 'GET').toUpperCase();
    const body = init.body instanceof URLSearchParams ? init.body.toString() : init.body ? String(init.body) : '';
    calls.push({ url: href, method, body, headers: init.headers || {} });
    if (!href.startsWith('https://challenges.cloudflare.com/') && !href.startsWith('https://api.github.com/repos/bitebait/otz-site/')) {
      throw new Error(`unexpected outbound ${href}`);
    }
    return handler({ url: href, method, body, headers: init.headers || {} });
  };
  return calls;
}

function post(body, options = {}) {
  const method = options.method || 'POST';
  const headers = {
    'content-type': 'application/json; charset=utf-8',
    origin: 'https://otzengine.dev',
    'cf-connecting-ip': '203.0.113.8',
    ...options.headers,
  };
  const init = { method, headers };
  if (method !== 'GET' && method !== 'HEAD') init.body = options.raw ?? JSON.stringify(body ?? {});
  return onRequest({
    request: new Request('https://otzengine.dev/api/submit-server', init),
    env: options.env === undefined ? env : options.env,
  });
}

async function errorOf(response) {
  const text = await response.text();
  return { status: response.status, text, body: text ? JSON.parse(text) : {} };
}

describe('public URL rules', () => {
  it('keeps the official host and rejects unsafe URLs without leaking the message', () => {
    assert.equal(publicURL('https://test.otzengine.dev'), 'test.otzengine.dev');
    for (const value of [
      'http://example.com',
      'https://user:secret@example.com',
      'https://127.0.0.1',
      `https://${['10', '0', '0', '1'].join('.')}`,
      'https://example.com/path?token=1',
      'https://bit.ly/abc',
      'javascript:alert(1)',
      'https://example.com\\@otzengine.dev',
      'https://2130706433',
      'https://0x7f.0.0.1',
    ]) {
      assert.throws(() => publicURL(value), (error) => !/\/home\/|node_modules|ENOENT/.test(error.message));
    }
  });

  it('neutralizes mentions and backticks', () => {
    const note = sanitizeNote('thanks @maintainer for the `fix` <ok> & more');
    assert.match(note, /@\u200bmaintainer/);
    assert.doesNotMatch(note, /@[A-Za-z0-9]/);
    assert.equal(note.includes('`'), false);
    assert.match(note, /&lt;ok&gt;/);
    assert.match(note, /&amp; more/);
  });

  it('strips bidi controls and neutralizes issue references and markdown', () => {
    const note = sanitizeNote('Closes #123 ![img](https://evil.example/a.png) \u202E\u2066\u200F\u061C\u202A\u200E');
    assert.match(note, /#\u200b123/);
    assert.equal(/(?<!&)#\d/.test(note), false);
    assert.equal(note.includes('['), false);
    assert.equal(note.includes(']'), false);
    assert.match(note, /&#91;img&#93;\(https:\/\/evil\.example\/a\.png\)/);
    assert.equal(/[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/.test(note), false);
    const today = '2026-12-16';
    const base = {
      name: 'Amber Ot',
      url: 'https://amber.example.com',
      region: 'EU',
      style: 'PvP',
      rates: 'exp x5',
      description: 'A small community server in São Paulo for weekend play.',
      consent: true,
      turnstile_token: 'token-ok',
    };
    assert.throws(() => buildCommunityServer({ ...base, name: 'Amber\u202E Ot' }, today));
    assert.throws(() => buildCommunityServer({ ...base, description: 'Weekend\u200F play for friends.' }, today));
    assert.throws(() => buildCommunityServer({ ...base, rates: 'exp\u061C x5' }, today));
    assert.throws(() => buildCommunityServer({ ...base, verification_note: 'All good\u2066' }, today));
  });
});

describe('submit server', () => {
  it('creates one community file and a sanitized pull request', async () => {
    const saved = {};
    const calls = mockFetch(({ url, method, body }) => {
      const parsed = new URL(url);
      if (parsed.origin === 'https://challenges.cloudflare.com') {
        assert.match(body, /secret=turnstile-secret-value/);
        assert.match(body, /response=token-ok/);
        assert.match(body, /remoteip=203.0.113.8/);
        return jsonResponse(200, { success: true, action: 'submit-server', hostname: 'otzengine.dev' });
      }
      const path = parsed.pathname.replace('/repos/bitebait/otz-site', '');
      if (path === '/issues' && method === 'GET') return jsonResponse(200, []);
      if (path === '/contents/src/data/servers/amber-ot.json' && method === 'GET') return jsonResponse(404, {});
      if (path === '/contents/src/data/servers' && method === 'GET') return jsonResponse(200, []);
      if (path === '/pulls' && method === 'GET') return jsonResponse(200, []);
      if (path === '/git/ref/heads/main') return jsonResponse(200, { object: { sha: 'a'.repeat(40) } });
      if (path === '/git/refs' && method === 'POST') return jsonResponse(201, {});
      if (path === '/contents/src/data/servers/amber-ot.json' && method === 'PUT') {
        saved.body = body;
        return jsonResponse(201, {});
      }
      if (path === '/pulls' && method === 'POST') {
        saved.pull = body;
        return jsonResponse(201, { number: 7, html_url: 'https://github.com/bitebait/otz-site/pull/7' });
      }
      if (path === '/issues/7/labels' && method === 'POST') return jsonResponse(404, { message: 'label missing' });
      throw new Error(`unexpected ${method} ${path}`);
    });
    const response = await post(valid);
    const text = await response.text();
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assertSecurityHeaders(response);
    assert.deepEqual(JSON.parse(text), { url: 'https://github.com/bitebait/otz-site/pull/7' });
    assert.equal(text.includes('turnstile-secret-value'), false);
    assert.equal(text.includes('github-token-value'), false);
    const written = JSON.parse(saved.body);
    assert.match(written.branch, /^submission\/amber-ot-[0-9a-f]{8}$/);
    const document = Buffer.from(written.content, 'base64').toString('utf8');
    const entry = JSON.parse(document);
    assert.equal(entry.status, 'community');
    assert.equal(Object.hasOwn(entry, 'official'), false);
    assert.equal(Object.hasOwn(entry, 'logo'), false);
    assert.equal(Object.hasOwn(entry, 'verification_note'), false);
    assert.equal(entry.slug, 'amber-ot');
    assert.match(document, /São Paulo/);
    assert.equal(schema(entry), true);
    const pull = JSON.parse(saved.pull);
    assert.match(pull.head, /^submission\/amber-ot-[0-9a-f]{8}$/);
    const fence = /```\n([\s\S]*?)\n```/.exec(pull.body);
    assert.ok(fence);
    assert.match(fence[1], /@\u200bmaintainer/);
    assert.match(fence[1], /&#96;fix&#96;/);
    assert.match(fence[1], /&lt;ok&gt;/);
    assert.match(fence[1], /Closes #\u200b12/);
    assert.equal(/(?<!&)#\d/.test(fence[1]), false);
    assert.match(fence[1], /&#91;x&#93;\(https:\/\/evil\.example\/a\.png\)/);
    assert.equal(fence[1].includes(']('), false);
    const outside = pull.body.replace(fence[0], '');
    assert.equal(outside.includes('`'), false);
    assert.equal(outside.includes('Closes #12'), false);
    assert.equal(outside.includes(']('), false);
    assert.equal(calls.some((call) => /amber\.example\.com|contact\.example\.com/.test(call.url)), false);
    assert.equal(calls.some((call) => call.url.startsWith('https://api.github.com/repos/bitebait/otz-site/issues/7/labels')), true);
  });

  it('rejects the wrong method, type, size, origin, and fetch site', async () => {
    const calls = mockFetch(() => { throw new Error('fetch should not run'); });
    const method = await errorOf(await post(valid, { method: 'GET' }));
    assert.equal(method.status, 405);
    assert.equal(method.body.error, 'invalid_input');
    const type = await errorOf(await post(valid, { headers: { 'content-type': 'text/plain' } }));
    assert.equal(type.status, 415);
    const size = await errorOf(await post(null, { raw: '{'.repeat(8193) }));
    assert.equal(size.status, 413);
    let read = false;
    const request = new Request('https://otzengine.dev/api/submit-server', {
      method: 'POST',
      headers: {
        'content-type': 'application/json; charset=utf-8',
        origin: 'https://otzengine.dev',
      },
      body: '{}',
    });
    const headers = new Headers(request.headers);
    headers.set('content-length', '8193');
    const early = await errorOf(await onRequest({
      request: {
        method: request.method,
        headers,
        arrayBuffer: async () => {
          read = true;
          return request.arrayBuffer();
        },
      },
      env,
    }));
    assert.equal(early.status, 413);
    assert.equal(early.body.error, 'invalid_input');
    assert.equal(read, false);
    const origin = await errorOf(await post(valid, { headers: { origin: 'https://evil.example' } }));
    assert.equal(origin.status, 403);
    const site = await errorOf(await post(valid, { headers: { 'sec-fetch-site': 'cross-site' } }));
    assert.equal(site.status, 403);
    assert.equal(calls.length, 0);
    const response = await post(valid, { method: 'PUT' });
    assert.equal(response.headers.get('allow'), 'POST');
    assertSecurityHeaders(response);
  });

  it('stops a chunked body over 8192 bytes without Content-Length', async () => {
    let reads = 0;
    let cancelled = false;
    const request = {
      method: 'POST',
      headers: new Headers({
        'content-type': 'application/json; charset=utf-8',
        origin: 'https://otzengine.dev',
      }),
      body: {
        getReader() {
          return {
            async read() {
              reads += 1;
              if (reads === 1) return { done: false, value: new Uint8Array(8000) };
              if (reads === 2) return { done: false, value: new Uint8Array(200) };
              if (reads === 3) return { done: false, value: new Uint8Array(100) };
              return { done: true };
            },
            async cancel() {
              cancelled = true;
            },
            releaseLock() {},
          };
        },
      },
    };
    const response = await onRequest({ request, env });
    const result = await errorOf(response);
    assert.equal(result.status, 413);
    assert.equal(result.body.error, 'invalid_input');
    assert.equal(reads, 2);
    assert.equal(cancelled, true);
    assertSecurityHeaders(response);
  });

  it('drops a filled honeypot before any outbound call', async () => {
    const calls = mockFetch(() => { throw new Error('fetch should not run'); });
    const result = await errorOf(await post({ ...valid, website_hp: 'https://spam.example.net' }));
    assert.equal(result.status, 400);
    assert.equal(result.body.error, 'invalid_input');
    assert.equal(calls.length, 0);
  });

  it('rejects a failed, mismatched, or foreign Turnstile verdict', async () => {
    for (const verdict of [
      { success: false, action: 'submit-server', hostname: 'otzengine.dev' },
      { success: true, action: 'login', hostname: 'otzengine.dev' },
      { success: true, action: 'submit-server', hostname: 'evil.example' },
    ]) {
      const calls = mockFetch(({ url }) => {
        if (!url.startsWith('https://challenges.cloudflare.com/')) throw new Error(url);
        return jsonResponse(200, verdict);
      });
      const result = await errorOf(await post(valid));
      assert.equal(result.status, 403);
      assert.equal(result.body.error, 'captcha_failed');
      assert.equal(calls.every((call) => call.url.startsWith('https://challenges.cloudflare.com/')), true);
    }
  });

  it('blocks privilege, path, and content attacks before any outbound call', async () => {
    const attacks = [
      { official: true },
      { status: 'verified' },
      { logo: '/media/servers/amber.webp' },
      { slug: 'otzgo' },
      { slug: '../secret' },
      { url: 'http://amber.example.com' },
      { url: `https://${['10', '0', '0', '1'].join('.')}` },
      { url: 'https://127.0.0.1' },
      { url: 'https://bit.ly/abc' },
      { url: 'https://test.otzengine.dev' },
      { name: 'Official Public Test Server' },
      { description: '<script>alert(1)</script>' },
      { description: 'Join at https://amber.example.com/now today.' },
      { name: 'SUPER SERVER' },
      { name: 'Amber 😀' },
      { name: 'Amber\u202E Ot' },
      { description: 'Weekend\u200F play for friends.' },
      { rates: 'exp\u061C x5' },
      { verification_note: 'All good\u2066' },
    ];
    for (const attack of attacks) {
      const calls = mockFetch(() => { throw new Error('fetch should not run'); });
      const result = await errorOf(await post({ ...valid, ...attack }));
      assert.equal(result.status, 400, JSON.stringify(attack));
      assert.equal(result.body.error, 'invalid_input');
      assert.equal(result.text.includes('github-token-value'), false);
      assert.equal(result.text.includes('turnstile-secret-value'), false);
      assert.equal(calls.length, 0, JSON.stringify(attack));
    }
  });

  it('returns queue_full and duplicate_server without opening a branch', async () => {
    const queueCalls = mockFetch(({ url }) => {
      if (url.startsWith('https://challenges.cloudflare.com/')) {
        return jsonResponse(200, { success: true, action: 'submit-server', hostname: 'otzengine.dev' });
      }
      if (url.includes('/issues?')) return jsonResponse(200, Array.from({ length: 20 }, () => ({ number: 1 })));
      throw new Error(url);
    });
    const queue = await errorOf(await post(valid));
    assert.equal(queue.status, 429);
    assert.equal(queue.body.error, 'queue_full');
    assert.equal(queueCalls.some((call) => call.method === 'POST' && call.url.includes('/git/refs')), false);

    const duplicate = mockFetch(({ url, method }) => {
      if (url.startsWith('https://challenges.cloudflare.com/')) {
        return jsonResponse(200, { success: true, action: 'submit-server', hostname: 'otzengine.dev' });
      }
      if (url.includes('/issues?')) return jsonResponse(200, []);
      if (url.includes('/contents/src/data/servers/amber-ot.json') && method === 'GET') return jsonResponse(200, { encoding: 'base64', content: encode('{}') });
      throw new Error(url);
    });
    const existing = await errorOf(await post(valid));
    assert.equal(existing.status, 409);
    assert.equal(existing.body.error, 'duplicate_server');
    assert.equal(duplicate.some((call) => call.method === 'POST' && call.url.includes('/git/refs')), false);

    const sameDomain = mockFetch(({ url, method }) => {
      if (url.startsWith('https://challenges.cloudflare.com/')) {
        return jsonResponse(200, { success: true, action: 'submit-server', hostname: 'otzengine.dev' });
      }
      if (url.includes('/issues?')) return jsonResponse(200, []);
      if (url.includes('/contents/src/data/servers/amber-ot.json')) return jsonResponse(404, {});
      if (url.includes('/contents/src/data/servers?')) {
        return jsonResponse(200, [{ path: 'src/data/servers/other-ot.json' }]);
      }
      if (url.includes('/contents/src/data/servers/other-ot.json') && method === 'GET') {
        return jsonResponse(200, {
          encoding: 'base64',
          content: encode(JSON.stringify({ url: 'https://www.amber.example.com/play' })),
        });
      }
      throw new Error(url);
    });
    const domain = await errorOf(await post(valid));
    assert.equal(domain.status, 409);
    assert.equal(sameDomain.some((call) => /amber\.example\.com/.test(call.url)), false);

    const samePull = mockFetch(({ url, method }) => {
      if (url.startsWith('https://challenges.cloudflare.com/')) {
        return jsonResponse(200, { success: true, action: 'submit-server', hostname: 'otzengine.dev' });
      }
      if (url.includes('/issues?')) return jsonResponse(200, []);
      if (url.includes('/contents/src/data/servers/amber-ot.json')) return jsonResponse(404, {});
      if (url.includes('/contents/src/data/servers?')) return jsonResponse(200, []);
      if (url.includes('/pulls?') && method === 'GET') {
        return jsonResponse(200, [{ title: 'Notes for amber.example.com', head: { ref: 'notes' } }]);
      }
      throw new Error(url);
    });
    const pull = await errorOf(await post(valid));
    assert.equal(pull.status, 409);
    assert.equal(samePull.some((call) => call.method === 'POST' && call.url.includes('api.github.com')), false);

    for (const review of [
      { title: 'Add community server amber-ot', head: { ref: 'unrelated' } },
      { title: 'Something else', head: { ref: 'submission/amber-ot-abcdef12' } },
      { title: 'Notes for www.amber.example.com', head: { ref: 'notes' } },
    ]) {
      const exact = mockFetch(({ url, method }) => {
        if (url.startsWith('https://challenges.cloudflare.com/')) {
          return jsonResponse(200, { success: true, action: 'submit-server', hostname: 'otzengine.dev' });
        }
        if (url.includes('/issues?')) return jsonResponse(200, []);
        if (url.includes('/contents/src/data/servers/amber-ot.json')) return jsonResponse(404, {});
        if (url.includes('/contents/src/data/servers?')) return jsonResponse(200, []);
        if (url.includes('/pulls?') && method === 'GET') return jsonResponse(200, [review]);
        throw new Error(url);
      });
      const match = await errorOf(await post(valid));
      assert.equal(match.status, 409, JSON.stringify(review));
      assert.equal(exact.some((call) => call.method === 'POST' && call.url.includes('/git/refs')), false);
    }

    const longer = mockFetch(({ url, method }) => {
      if (url.startsWith('https://challenges.cloudflare.com/')) {
        return jsonResponse(200, { success: true, action: 'submit-server', hostname: 'otzengine.dev' });
      }
      if (url.includes('/issues?')) return jsonResponse(200, []);
      if (url.includes('/contents/src/data/servers/amber-ot.json')) return jsonResponse(404, {});
      if (url.includes('/contents/src/data/servers?')) return jsonResponse(200, []);
      if (url.includes('/pulls?') && method === 'GET') {
        return jsonResponse(200, [
          { title: 'Add community server amber-ot-extra', head: { ref: 'submission/amber-ot-extra-abcdef12' } },
          { title: 'Notes for notamber.example.com and amber.example.com.evil', head: { ref: 'notes' } },
        ]);
      }
      throw new Error(url);
    });
    const unrelated = await errorOf(await post(valid));
    assert.equal(unrelated.status, 502);
    assert.equal(unrelated.body.error, 'upstream_error');
    assert.equal(longer.some((call) => call.method === 'POST' && call.url.includes('/git/refs')), false);

    const unlabeled = mockFetch(({ url, method }) => {
      if (url.startsWith('https://challenges.cloudflare.com/')) {
        return jsonResponse(200, { success: true, action: 'submit-server', hostname: 'otzengine.dev' });
      }
      if (url.includes('/issues?')) return jsonResponse(200, []);
      if (url.includes('/contents/src/data/servers/amber-ot.json') && method === 'GET') return jsonResponse(404, {});
      if (url.includes('/contents/src/data/servers?')) return jsonResponse(200, []);
      if (url.includes('/pulls?') && method === 'GET') {
        return jsonResponse(200, Array.from({ length: 20 }, (_, index) => ({
          title: `notes ${index}`,
          head: { ref: `submission/other-ot-${index.toString(16).padStart(8, '0')}` },
        })));
      }
      throw new Error(url);
    });
    const hiddenQueue = await errorOf(await post(valid));
    assert.equal(hiddenQueue.status, 429);
    assert.equal(hiddenQueue.body.error, 'queue_full');
    assert.equal(unlabeled.some((call) => call.method === 'POST' && call.url.includes('/git/refs')), false);
  });

  it('stays unavailable when a secret is missing and never echoes it', async () => {
    const calls = mockFetch(() => { throw new Error('fetch should not run'); });
    const result = await errorOf(await post(valid, { env: { TURNSTILE_SECRET_KEY: 'canary-secret-value' } }));
    assert.equal(result.status, 503);
    assert.equal(result.body.error, 'submission_unavailable');
    assert.equal(result.text.includes('canary-secret-value'), false);
    assert.equal(calls.length, 0);
  });

  it('deletes an orphan branch when the pull request fails', async () => {
    let deleted = '';
    mockFetch(({ url, method }) => {
      if (url.startsWith('https://challenges.cloudflare.com/')) {
        return jsonResponse(200, { success: true, action: 'submit-server', hostname: 'otzengine.dev' });
      }
      if (url.includes('/issues?')) return jsonResponse(200, []);
      if (url.includes('/contents/src/data/servers/amber-ot.json') && method === 'GET') return jsonResponse(404, {});
      if (url.includes('/contents/src/data/servers?')) return jsonResponse(200, []);
      if (url.includes('/pulls?') && method === 'GET') return jsonResponse(200, []);
      if (url.includes('/git/ref/heads/main')) return jsonResponse(200, { object: { sha: 'b'.repeat(40) } });
      if (url.endsWith('/git/refs') && method === 'POST') return jsonResponse(201, {});
      if (url.includes('/contents/src/data/servers/amber-ot.json') && method === 'PUT') return jsonResponse(201, {});
      if (url.endsWith('/pulls') && method === 'POST') return jsonResponse(500, { message: 'github-token-value' });
      if (method === 'DELETE' && url.includes('/git/refs/heads/submission/')) {
        deleted = url;
        return jsonResponse(204, null);
      }
      throw new Error(`${method} ${url}`);
    });
    const result = await errorOf(await post(valid));
    assert.equal(result.status, 502);
    assert.equal(result.body.error, 'upstream_error');
    assert.equal(result.text.includes('github-token-value'), false);
    assert.match(deleted, /\/git\/refs\/heads\/submission\/amber-ot-[0-9a-f]{8}$/);
  });

  it('stores one description, normalizes email and version, and omits an empty version', () => {
    const today = '2026-12-14';
    const base = {
      name: 'Amber Ot',
      url: 'https://amber.example.com',
      region: 'EU',
      style: 'PvP',
      rates: 'exp x5',
      description: 'A small community server in São Paulo for weekend play.',
      consent: true,
      turnstile_token: 'token-ok',
    };
    const emailed = buildCommunityServer({ ...base, contact: 'admin@amber.example.com', otz_version: '0.2.0', locale: 'en' }, today);
    assert.equal(emailed.entry.contact, 'mailto:admin@amber.example.com');
    assert.equal(emailed.entry.otz_version, 'v0.2.0');
    assert.equal(emailed.entry.description, base.description);
    assert.deepEqual(emailed.entry.languages, ['en']);
    assert.equal(schema(emailed.entry), true);
    const bare = buildCommunityServer(base, today);
    assert.equal(Object.hasOwn(bare.entry, 'otz_version'), false);
    assert.deepEqual(bare.entry.languages, ['en']);
    assert.equal(schema(bare.entry), true);
  });
});
