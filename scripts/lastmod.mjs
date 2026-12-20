import { execFileSync } from 'node:child_process';

const cache = new Map();

export function fileDates(repo) {
  const key = String(repo);
  const hit = cache.get(key);
  if (hit) return hit;
  const dates = new Map();
  try {
    const out = execFileSync('git', ['log', '--format=%cs', '--name-only'], {
      cwd: key,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let current = '';
    for (const line of out.split('\n')) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(line)) {
        current = line;
        continue;
      }
      const file = line.trim();
      if (!file || !current || dates.has(file)) continue;
      dates.set(file, current);
    }
  } catch {
    // Missing git history falls back to the release date.
  }
  cache.set(key, dates);
  return dates;
}

export function latestOf(repo, files, fallback) {
  const dates = fileDates(repo);
  const found = files.map((file) => dates.get(file)).filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date || ''));
  found.sort();
  return found.at(-1) || fallback;
}
