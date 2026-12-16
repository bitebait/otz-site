import { engine, pathFor, relFor, type Locale } from '../config';
import { ui } from '../data/ui';

export type NavLink = {
  key: 'home' | 'docs' | 'download' | 'compare' | 'servers' | 'changelog' | 'github';
  href: string;
  label: string;
  external: boolean;
  current: boolean;
};

export function primaryNav(locale: Locale, slug = '', docs = false): NavLink[] {
  const labels = ui[locale].nav;
  const keys = ['home', 'docs', 'download', 'compare', 'servers', 'changelog'] as const;
  const items: NavLink[] = keys.map((key) => {
    const target = key === 'home' ? '' : key;
    const current = docs
      ? key === 'docs'
      : key === 'home'
        ? slug === ''
        : slug === key || slug.startsWith(`${key}/`);
    return { key, href: pathFor(locale, target), label: labels[key], external: false, current };
  });
  items.push({ key: 'github', href: engine, label: 'GitHub', external: true, current: false });
  return items;
}

export const navRel = relFor;
