import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import starlight from '@astrojs/starlight';
import { engine, locales, siteURL } from './src/config.ts';
import cloudflareHeaders from './scripts/cloudflare-headers.mjs';
import { markdownGuard, visitMarkdown, wrapMarkdownTables } from './scripts/markdown-guard.mjs';

function externalLinkRel() {
  return (tree) => {
    visitMarkdown(tree);
    wrapMarkdownTables(tree);
  };
}

const sidebar = [
  {
    label: 'Get started',
    translations: { es: 'Empieza aquí', 'pt-BR': 'Comece aqui' },
    collapsed: false,
    items: [
      { slug: 'docs', label: 'Overview', translations: { es: 'Resumen', 'pt-BR': 'Visão geral' } },
      { slug: 'docs/install', label: 'Installation', translations: { es: 'Instalación', 'pt-BR': 'Instalação' } },
      { slug: 'docs/migration', label: 'Migrating from TFS 0.4', translations: { es: 'Migración desde TFS 0.4', 'pt-BR': 'Migração do TFS 0.4' } },
      { slug: 'docs/upgrading', label: 'Upgrading OTZ', translations: { es: 'Actualizar OTZ', 'pt-BR': 'Atualizar o OTZ' } },
    ],
  },
  {
    label: 'Production and reference',
    translations: { es: 'Producción y referencia', 'pt-BR': 'Produção e referência' },
    collapsed: false,
    items: [
      { slug: 'docs/compatibility', label: 'Compatibility', translations: { es: 'Compatibilidad', 'pt-BR': 'Compatibilidade' } },
      { slug: 'docs/configuration', label: 'config.lua Reference', translations: { es: 'Referencia de config.lua', 'pt-BR': 'Referência do config.lua' } },
      { slug: 'docs/operations', label: 'Operations and Docker', translations: { es: 'Operación y Docker', 'pt-BR': 'Operação e Docker' } },
    ],
  },
  {
    label: 'Project',
    translations: { es: 'Proyecto', 'pt-BR': 'Projeto' },
    collapsed: false,
    items: [
      { slug: 'docs/security', label: 'Security', translations: { es: 'Seguridad', 'pt-BR': 'Segurança' } },
      { slug: 'docs/contributing', label: 'Contributing', translations: { es: 'Contribuir', 'pt-BR': 'Contribuir' } },
    ],
  },
];

export default defineConfig({
  site: siteURL,
  trailingSlash: 'always',
  // Astro 7 defaults this to 'jsx' and drops spaces between inline tags.
  compressHTML: true,
  build: { inlineStylesheets: 'never' },
  markdown: { processor: unified({ rehypePlugins: [externalLinkRel] }) },
  integrations: [
    // Use the sitemap endpoints in src/pages for translation-aware indexing.
    { name: '@astrojs/sitemap' },
    starlight({
      title: 'OTZ',
      titleDelimiter: '·',
      favicon: '/favicon.svg',
      disable404Route: true,
      customCss: ['./src/styles/docs.css'],
      components: {
        Head: './src/components/docs/Head.astro',
        Header: './src/components/docs/Header.astro',
        Footer: './src/components/docs/Footer.astro',
        Sidebar: './src/components/docs/Sidebar.astro',
        LanguageSelect: './src/components/docs/LanguageSelect.astro',
        MarkdownContent: './src/components/docs/MarkdownContent.astro',
        MobileMenuToggle: './src/components/docs/MobileNavigation.astro',
        PageTitle: './src/components/docs/PageTitle.astro',
        Search: './src/components/docs/Search.astro',
        SiteTitle: './src/components/docs/SiteTitle.astro',
        SocialIcons: './src/components/docs/SocialIcons.astro',
      },
      defaultLocale: 'en',
      locales,
      head: [{
        tag: 'link',
        attrs: {
          rel: 'alternate',
          type: 'application/atom+xml',
          title: 'OTZ Releases',
          href: '/releases.xml',
        },
      }],
      social: [{ icon: 'github', label: 'GitHub', href: engine }],
      sidebar,
    }),
    cloudflareHeaders(),
    markdownGuard(),
  ],
});
