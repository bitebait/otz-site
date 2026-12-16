import { buildCommunityServer, publicURL, sanitizeNote, utcDay } from '../../src/lib/server-validation.ts';

const repoPattern = /^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/;
const turnstileURL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const serverFile = /^src\/data\/servers\/([a-z0-9-]{3,40})\.json$/;
const branchPattern = /^submission\/[a-z0-9-]{3,40}-[0-9a-f]{8}$/;

type Env = {
  GITHUB_SUBMISSION_TOKEN?: string;
  TURNSTILE_SECRET_KEY?: string;
  GITHUB_REPO?: string;
  ALLOWED_ORIGINS?: string;
  MAX_PENDING_SUBMISSIONS?: string;
};

const headers = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'cross-origin-resource-policy': 'same-origin',
  'x-robots-tag': 'noindex, nofollow',
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'",
};

const maxBodyBytes = 8192;

async function readBoundedBody(request: Request): Promise<Uint8Array | Response> {
  if (request.body == null) {
    const raw = await request.arrayBuffer();
    if (raw.byteLength > maxBodyBytes) return fail(413, 'invalid_input');
    return new Uint8Array(raw);
  }
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = value ?? new Uint8Array();
    total += chunk.byteLength;
    if (total > maxBodyBytes) {
      await reader.cancel();
      return fail(413, 'invalid_input');
    }
    if (chunk.byteLength) chunks.push(chunk);
  }
  reader.releaseLock();
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

function fail(status: number, code: string, extra?: Record<string, string>): Response {
  return new Response(JSON.stringify({ error: code }), { status, headers: { ...headers, ...extra } });
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function filled(value: unknown): boolean {
  if (typeof value === 'string') return value.trim().length > 0;
  return value != null && value !== false;
}

function origins(env: Env): string[] {
  const allowed = ['https://otzengine.dev'];
  for (const item of text(env.ALLOWED_ORIGINS).split(',')) {
    if (!item) continue;
    try {
      const url = new URL(item);
      if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) continue;
      if (!allowed.includes(url.origin)) allowed.push(url.origin);
    } catch {
      continue;
    }
  }
  return allowed;
}

function pendingLimit(value: unknown): number {
  if (value == null || value === '') return 20;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) return 20;
  return parsed;
}

function githubURL(repo: string, pathname: string, query?: Record<string, string>): string {
  const url = new URL(`https://api.github.com/repos/${repo}${pathname}`);
  if (query) {
    for (const [key, item] of Object.entries(query)) url.searchParams.set(key, item);
  }
  return url.href;
}

function assertOutbound(url: string, repo: string): void {
  const parsed = new URL(url);
  const githubPrefix = `/repos/${repo}/`;
  const allowed = parsed.href === turnstileURL || (parsed.origin === 'https://api.github.com' && parsed.pathname.startsWith(githubPrefix));
  if (!allowed || parsed.username || parsed.password) throw new Error('upstream');
}

async function outbound(url: string, repo: string, init?: RequestInit): Promise<Response> {
  assertOutbound(url, repo);
  const response = await fetch(url, { ...init, redirect: 'manual' });
  if (response.status >= 300 && response.status < 400) throw new Error('upstream');
  return response;
}

async function readJSON(response: Response): Promise<unknown> {
  const body = await response.text();
  if (body.length > 1_000_000) throw new Error('upstream');
  if (!body) return null;
  try {
    return JSON.parse(body);
  } catch {
    throw new Error('upstream');
  }
}

function githubHeaders(token: string, extra?: Record<string, string>): Record<string, string> {
  return {
    accept: 'application/vnd.github+json',
    authorization: `Bearer ${token}`,
    'user-agent': 'otz-site',
    'x-github-api-version': '2022-11-28',
    ...extra,
  };
}

async function github(repo: string, token: string, pathname: string, query?: Record<string, string>, init?: RequestInit): Promise<Response> {
  const url = githubURL(repo, pathname, query);
  const extra = init?.headers && !(init.headers instanceof Headers) && !Array.isArray(init.headers)
    ? init.headers as Record<string, string>
    : undefined;
  return outbound(url, repo, { ...init, headers: githubHeaders(token, extra) });
}

function shortId(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function encodeBase64(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function decodeBase64(value: string): string {
  const binary = atob(value.replace(/\s/g, ''));
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mentionsHost(value: string, host: string): boolean {
  if (!host) return false;
  const pattern = new RegExp(`(?:^|[^a-z0-9.-])(?:www\\.)?${escapeRegExp(host)}(?=$|[^a-z0-9.-])`, 'i');
  return pattern.test(value);
}

function sameServer(title: string, ref: string, slug: string, host: string): boolean {
  const normalizedTitle = title.trim().toLowerCase();
  const normalizedRef = ref.trim().toLowerCase();
  if (normalizedTitle === `add community server ${slug}`) return true;
  if (new RegExp(`^submission/${escapeRegExp(slug)}-[0-9a-f]{8}$`, 'i').test(normalizedRef)) return true;
  return mentionsHost(title, host) || mentionsHost(ref, host);
}

export async function onRequest(context: { request: Request; env?: Env }): Promise<Response> {
  const request = context.request;
  const env = context.env || {};
  if (request.method !== 'POST') return fail(405, 'invalid_input', { allow: 'POST' });
  const media = (request.headers.get('content-type') || '').split(';', 1)[0].trim().toLowerCase();
  if (media !== 'application/json') return fail(415, 'invalid_input');
  const declaredLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(declaredLength) && declaredLength > maxBodyBytes) return fail(413, 'invalid_input');
  let raw: Uint8Array;
  try {
    const read = await readBoundedBody(request);
    if (read instanceof Response) return read;
    raw = read;
  } catch {
    return fail(400, 'invalid_input');
  }
  const allowed = origins(env);
  const origin = request.headers.get('origin');
  if (!origin || !allowed.includes(origin)) return fail(403, 'invalid_input');
  const site = request.headers.get('sec-fetch-site');
  if (site && site.toLowerCase() !== 'same-origin') return fail(403, 'invalid_input');
  let data: unknown;
  try {
    data = JSON.parse(new TextDecoder().decode(raw));
  } catch {
    return fail(400, 'invalid_input');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return fail(400, 'invalid_input');
  const record = data as Record<string, unknown>;
  if (filled(record.website_hp)) return fail(400, 'invalid_input');
  let built: ReturnType<typeof buildCommunityServer>;
  try {
    built = buildCommunityServer(record, utcDay());
  } catch {
    return fail(400, 'invalid_input');
  }
  const token = text(env.GITHUB_SUBMISSION_TOKEN);
  const turnstile = text(env.TURNSTILE_SECRET_KEY);
  const repo = text(env.GITHUB_REPO) || 'bitebait/otz-site';
  if (!token || !turnstile || !repoPattern.test(repo)) return fail(503, 'submission_unavailable');
  const filePath = `src/data/servers/${built.slug}.json`;
  if (!serverFile.test(filePath)) return fail(400, 'invalid_input');
  const document = `${JSON.stringify(built.entry, null, 2)}\n`;
  if (new TextEncoder().encode(document).byteLength > 8192) return fail(400, 'invalid_input');
  let branch = '';
  try {
    const form = new URLSearchParams();
    form.set('secret', turnstile);
    form.set('response', String(record.turnstile_token || ''));
    const remote = request.headers.get('cf-connecting-ip');
    if (remote) form.set('remoteip', remote);
    const captcha = await outbound(turnstileURL, repo, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    let verdict: { success?: unknown; action?: unknown; hostname?: unknown } = {};
    try {
      verdict = await readJSON(captcha) as { success?: unknown; action?: unknown; hostname?: unknown };
    } catch {
      return fail(403, 'captcha_failed');
    }
    const originHost = new URL(origin).hostname;
    if (!captcha.ok || verdict?.success !== true || verdict.action !== 'submit-server' || verdict.hostname !== originHost) {
      return fail(403, 'captcha_failed');
    }
    const open = await github(repo, token, '/issues', { state: 'open', labels: 'server-submission', per_page: '100' });
    if (!open.ok) throw new Error('upstream');
    const queued = await readJSON(open);
    if (!Array.isArray(queued)) throw new Error('upstream');
    if (queued.length >= pendingLimit(env.MAX_PENDING_SUBMISSIONS)) return fail(429, 'queue_full');
    const existing = await github(repo, token, `/contents/${filePath}`, { ref: 'main' });
    if (existing.status !== 404) {
      if (existing.ok) return fail(409, 'duplicate_server');
      throw new Error('upstream');
    }
    const directory = await github(repo, token, '/contents/src/data/servers', { ref: 'main' });
    if (directory.status !== 404) {
      if (!directory.ok) throw new Error('upstream');
      const files = await readJSON(directory);
      if (!Array.isArray(files)) throw new Error('upstream');
      if (files.length > 200) throw new Error('upstream');
      for (const file of files) {
        const path = typeof file?.path === 'string' ? file.path : '';
        if (!serverFile.test(path) || path === filePath) continue;
        const item = await github(repo, token, `/contents/${path}`, { ref: 'main' });
        if (!item.ok) throw new Error('upstream');
        const payload = await readJSON(item) as { content?: unknown; encoding?: unknown };
        if (payload?.encoding !== 'base64' || typeof payload.content !== 'string') throw new Error('upstream');
        let listed: { url?: unknown };
        try {
          listed = JSON.parse(decodeBase64(payload.content));
        } catch {
          throw new Error('upstream');
        }
        if (listed && typeof listed.url === 'string') {
          try {
            if (publicURL(listed.url) === built.host) return fail(409, 'duplicate_server');
          } catch {
            continue;
          }
        }
      }
    }
    const pulls = await github(repo, token, '/pulls', { state: 'open', per_page: '100' });
    if (!pulls.ok) throw new Error('upstream');
    const reviews = await readJSON(pulls);
    if (!Array.isArray(reviews)) throw new Error('upstream');
    let openSubmissionPulls = 0;
    for (const review of reviews) {
      const ref = typeof review?.head?.ref === 'string' ? review.head.ref : '';
      if (branchPattern.test(ref)) openSubmissionPulls += 1;
    }
    if (Math.max(queued.length, openSubmissionPulls) >= pendingLimit(env.MAX_PENDING_SUBMISSIONS)) {
      return fail(429, 'queue_full');
    }
    for (const review of reviews) {
      const title = typeof review?.title === 'string' ? review.title : '';
      const ref = typeof review?.head?.ref === 'string' ? review.head.ref : '';
      if (sameServer(title, ref, built.slug, built.host)) return fail(409, 'duplicate_server');
    }
    const head = await github(repo, token, '/git/ref/heads/main');
    if (!head.ok) throw new Error('upstream');
    const main = await readJSON(head) as { object?: { sha?: unknown } };
    const sha = main?.object?.sha;
    if (typeof sha !== 'string' || !/^[0-9a-f]{40}$/i.test(sha)) throw new Error('upstream');
    branch = `submission/${built.slug}-${shortId()}`;
    if (!branchPattern.test(branch)) throw new Error('upstream');
    const created = await github(repo, token, '/git/refs', undefined, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ref: `refs/heads/${branch}`, sha }),
    });
    if (!created.ok) throw new Error('upstream');
    const written = await github(repo, token, `/contents/${filePath}`, undefined, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        message: `Add community server ${built.slug}`,
        content: encodeBase64(document),
        branch,
      }),
    });
    if (!written.ok) throw new Error('upstream');
    const bodyLines = [
      'Community server submission.',
      '',
      `- Name: ${sanitizeNote(String(built.entry.name))}`,
      `- URL: ${sanitizeNote(String(built.entry.url))}`,
      `- Slug: ${built.slug}`,
    ];
    if (built.note) bodyLines.push('', 'Note:', '', '```', sanitizeNote(built.note), '```');
    const body = bodyLines.join('\n');
    const opened = await github(repo, token, '/pulls', undefined, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        title: `Add community server ${built.slug}`,
        head: branch,
        base: 'main',
        body,
      }),
    });
    if (!opened.ok) throw new Error('upstream');
    const pull = await readJSON(opened) as { number?: unknown; html_url?: unknown };
    const number = pull?.number;
    const url = pull?.html_url;
    if (typeof number !== 'number' || typeof url !== 'string' || !/^https:\/\/github\.com\/[^/\s]+\/[^/\s]+\/pull\/\d+$/.test(url)) {
      throw new Error('upstream');
    }
    try {
      await github(repo, token, `/issues/${number}/labels`, undefined, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ labels: ['server-submission'] }),
      });
    } catch {
      // A missing label must not discard the pull request.
    }
    return new Response(JSON.stringify({ url }), { status: 200, headers });
  } catch {
    if (branch) {
      try {
        await github(repo, token, `/git/refs/heads/${branch}`, undefined, { method: 'DELETE' });
      } catch {
        // Best effort. The caller still receives a closed error.
      }
    }
    return fail(502, 'upstream_error');
  }
}
