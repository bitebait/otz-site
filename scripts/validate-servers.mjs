import { readdir, readFile, stat } from 'node:fs/promises';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import sharp from 'sharp';
import { assertPlainServerText, officialHost, publicContact, publicURL } from '../src/lib/server-validation.ts';

const data = new URL('../src/data/', import.meta.url);
const catalog = new URL('servers/', data);
const entryLimit = 8 * 1024;
const readEntry = async (url) => {
  const raw = await readFile(url);
  if (raw.byteLength > entryLimit) throw new Error('entry exceeds 8 KiB');
  try {
    return JSON.parse(raw.toString('utf8'));
  } catch {
    throw new Error('invalid JSON');
  }
};
const ajv = addFormats(new Ajv({ allErrors: true }));
const validate = ajv.compile(JSON.parse(await readFile(new URL('servers.schema.json', data), 'utf8')));
const publicDomains = new Set();

async function validateLogo(logo) {
  const url = new URL(`../public${logo}`, import.meta.url);
  let file;
  try {
    file = await stat(url);
  } catch {
    throw new Error('logo file is missing');
  }
  if (file.size > 40 * 1024) throw new Error('logo exceeds 40 KiB');
  const buffer = await readFile(url);
  let format, width, height;
  try {
    ({ format, width, height } = await sharp(buffer).metadata());
  } catch {
    throw new Error('logo could not be read');
  }
  if (format !== logo.split('.').at(-1) || [width, height].some((size) => !(size >= 40 && size <= 96))) {
    throw new Error('logo format and dimensions must match the file (40 to 96 px per axis)');
  }
  if (format === 'svg' && /<!DOCTYPE|<!ENTITY|<\s*(?:script|foreignObject)\b|\bon[a-z]+\s*=|(?:href|src)\s*=\s*["']\s*[^#\s"']|url\(\s*["']?\s*[^#\s)]/i.test(buffer.toString('utf8'))) {
    throw new Error('SVG logos must be static and self-contained');
  }
}

function safeMessage(error) {
  const message = error instanceof Error ? error.message : 'invalid entry';
  const line = message.split('\n')[0];
  if (/\/home\/|node_modules|ENOENT|EACCES|Error:/.test(line)) return 'invalid entry';
  return line.slice(0, 240);
}

function checkLimits() {
  const accepted = publicURL('https://test.otzengine.dev');
  if (accepted !== officialHost) throw new Error('official host check drifted');
  const rejected = [
    'http://example.com',
    'https://user:secret@example.com',
    'https://127.0.0.1',
    'https://example.com/path?token=1',
    'https://bit.ly/abc',
    'javascript:alert(1)',
    'https://example.com\\@otzengine.dev',
    'https://2130706433',
    'https://0x7f.0.0.1',
  ];
  for (const value of rejected) {
    let failed = false;
    try {
      publicURL(value);
    } catch (error) {
      failed = true;
      if (safeMessage(error) !== error.message) throw new Error('validator error leaks a path');
    }
    if (!failed) throw new Error('validator accepted an unsafe URL');
  }
}

async function validateEntry(server, file) {
  if (!validate(server)) throw new Error(validate.errors.map(({ instancePath, message }) => `${instancePath || '/'} ${message}`).join('; '));
  if (file !== `${server.slug}.json`) throw new Error('slug must match the file name');
  const host = publicURL(server.url);
  if (server.official || server.slug === 'otzgo' || host === officialHost) {
    if (!server.official || server.slug !== 'otzgo' || host !== officialHost ||
        server.status !== 'verified' || !server.login_port || !server.game_port) {
      throw new Error('official listing must be the verified OTZ public test server with both ports');
    }
  } else if ((server.otz_version && !/^v/.test(server.otz_version)) || /Official Public Test Server/i.test(server.name)) {
    throw new Error('community listings must use a valid version format and their own name');
  }
  if (server.contact) publicContact(server.contact);
  assertPlainServerText(server);
  if (server.logo) await validateLogo(server.logo);
  if (publicDomains.has(host)) throw new Error('server domain already listed');
  publicDomains.add(host);
}

async function validateChangelog() {
  let raw;
  try {
    raw = await readFile(new URL('changelog.json', data));
  } catch (error) {
    if (error?.code === 'ENOENT') return;
    throw error;
  }
  if (raw.byteLength > 1024 * 1024) throw new Error('changelog exceeds 1 MiB');
  let body;
  try {
    body = JSON.parse(raw.toString('utf8'));
  } catch {
    throw new Error('invalid JSON');
  }
  const schema = JSON.parse(await readFile(new URL('changelog.schema.json', data), 'utf8'));
  const check = ajv.compile(schema);
  if (!check(body)) throw new Error(check.errors.map(({ instancePath, message }) => `${instancePath || '/'} ${message}`).join('; '));
}

checkLimits();
const files = (await readdir(catalog)).filter((file) => !file.startsWith('_') && file.endsWith('.json')).sort();
if (!files.includes('otzgo.json')) throw new Error('Official server is missing from the catalog');
for (const file of files) {
  try {
    await validateEntry(await readEntry(new URL(file, catalog)), file);
  } catch (error) {
    console.error(`${file}: ${safeMessage(error)}`);
    process.exitCode = 1;
  }
}
try {
  await validateChangelog();
} catch (error) {
  console.error(`changelog.json: ${safeMessage(error)}`);
  process.exitCode = 1;
}
if (!process.exitCode) console.log(`Validated ${files.length} server entries.`);
