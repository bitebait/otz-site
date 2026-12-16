import template from '../data/_templates/server-template.json';

export function GET() {
  return new Response(JSON.stringify(template, null, 2) + '\n', {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
