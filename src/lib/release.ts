import release from '../data/release.json' with { type: 'json' };

export function isV020OrNewer(tag: string | undefined = release.tag): boolean {
  const match = /^v(\d+)\.(\d+)\.(\d+)$/.exec(tag ?? '');
  if (!match) return false;
  const major = Number(match[1]);
  const minor = Number(match[2]);
  return major > 0 || minor >= 2;
}

export const releaseTag = /^v\d+\.\d+\.\d+$/.test(release.tag) ? release.tag : 'v0.1.0';
