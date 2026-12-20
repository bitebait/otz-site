import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import logo from '../../../assets/otz-logo-dark-r1.svg?raw';
import type { Locale } from '../../../config';
import { languages } from '../../../config';
import { renderDocCard } from '../../../../scripts/doc-og.mjs';

const docsRoot = path.join(process.cwd(), 'src/content/docs');

const sectionCopy: Record<string, Record<Locale, string>> = {
  index: { en: 'Get started', es: 'Empieza aquí', 'pt-br': 'Comece aqui' },
  install: { en: 'Get started', es: 'Empieza aquí', 'pt-br': 'Comece aqui' },
  migration: { en: 'Get started', es: 'Empieza aquí', 'pt-br': 'Comece aqui' },
  upgrading: { en: 'Get started', es: 'Empieza aquí', 'pt-br': 'Comece aqui' },
  compatibility: { en: 'Production and reference', es: 'Producción y referencia', 'pt-br': 'Produção e referência' },
  configuration: { en: 'Production and reference', es: 'Producción y referencia', 'pt-br': 'Produção e referência' },
  operations: { en: 'Production and reference', es: 'Producción y referencia', 'pt-br': 'Produção e referência' },
  security: { en: 'Project', es: 'Proyecto', 'pt-br': 'Projeto' },
  contributing: { en: 'Project', es: 'Proyecto', 'pt-br': 'Projeto' },
};

function pageName(file: string) {
  return file === 'index.md' ? 'index' : file.replace(/\.md$/, '');
}

function titleOf(markdown: string, fallback: string) {
  return /^title:\s*"([^"]+)"/m.exec(markdown)?.[1] || fallback;
}

export function getStaticPaths() {
  return languages.flatMap((locale) => {
    const dir = path.join(docsRoot, locale);
    return readdirSync(dir)
      .filter((file) => file.endsWith('.md'))
      .map((file) => {
        const page = pageName(file);
        const raw = readFileSync(path.join(dir, file), 'utf8');
        const section = sectionCopy[page]?.[locale] || 'Docs';
        return {
          params: { slug: `${locale}/${page}` },
          props: { title: titleOf(raw, page), section, locale },
        };
      });
  });
}

export async function GET({ props }: { props: { title: string; section: string; locale: Locale } }) {
  const png = await renderDocCard({ ...props, logo });
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
}
