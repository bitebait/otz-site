import { defineCollection, z } from 'astro:content';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';

export const collections = {
  docs: defineCollection({
    loader: docsLoader({
      generateId: ({ entry }) => {
        const [locale, ...parts] = entry.replace(/\.[^.]+$/, '').split('/');
        if (parts.at(-1) === 'index') parts.pop();
        return [locale, 'docs', ...parts].join('/');
      },
    }),
    schema: docsSchema({
      extend: z.object({ lang: z.string().optional() }),
    }),
  }),
  i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() }),
};
