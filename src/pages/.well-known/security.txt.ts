import { securityExpires } from '../../lib/security-expires';

const body = [
  'Contact: https://github.com/bitebait/otz/security/advisories/new',
  `Expires: ${securityExpires()}`,
  'Preferred-Languages: en, pt-BR, es',
  'Canonical: https://otzengine.dev/.well-known/security.txt',
  'Policy: https://github.com/bitebait/otz/blob/main/SECURITY.md',
].join('\n');

export function GET() {
  return new Response(`${body}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
