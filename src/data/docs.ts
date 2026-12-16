import { getCollection } from 'astro:content';
import { languages, locales, type Locale } from '../config';

export { docsLanding } from './docs-landing';

export async function translatedDocs() {
  const grouped = new Map<string, Locale[]>();
  const docs = await getCollection('docs', ({ data }) => !data.draft);
  for (const { id, data } of docs) {
    const [prefix, ...parts] = id.split('/');
    const locale = languages.find((code) => code === prefix);
    if (!locale || (data.lang && data.lang.toLowerCase() !== locales[locale].lang.toLowerCase())) continue;
    const slug = parts.join('/');
    if (!grouped.has(slug)) grouped.set(slug, []);
    grouped.get(slug)!.push(locale);
  }
  return grouped;
}
