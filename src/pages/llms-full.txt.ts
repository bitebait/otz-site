import { siteURL } from '../config';
import { buildLlmsFull } from '../lib/llms-full';
import { releaseTag } from '../lib/release';

export function GET({ site }: { site?: URL }) {
  const origin = site ?? new URL(siteURL);
  return new Response(buildLlmsFull(releaseTag, origin.origin), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
