import { engine } from '../config.ts';

export const sourceLicense = 'https://www.gnu.org/licenses/gpl-3.0.html';

export type FaqEntry = { question: string; answer: string };
export type Crumb = { name: string; item: string };
export type HowToStep = { name: string; text: string };
export type HowToSection = { name: string; steps: HowToStep[] };

export function softwareSourceCode(input: { url: string; dateModified: string; version: string }) {
  return {
    '@type': 'SoftwareSourceCode',
    name: 'OTZ',
    codeRepository: engine,
    programmingLanguage: 'Go',
    license: sourceLicense,
    version: input.version,
    url: input.url,
    dateModified: input.dateModified,
  };
}

export function breadcrumbList(items: Crumb[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((entry, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: entry.name,
      item: entry.item,
    })),
  };
}

function howToStep(step: HowToStep, position: number) {
  return { '@type': 'HowToStep', position, name: step.name, text: step.text };
}

export function howTo(input: {
  name: string;
  description?: string;
  inLanguage: string;
  dateModified?: string;
  steps?: HowToStep[];
  sections?: HowToSection[];
}) {
  const step = input.sections?.length
    ? input.sections.map((section, index) => ({
      '@type': 'HowToSection',
      position: index + 1,
      name: section.name,
      itemListElement: section.steps.map((item, itemIndex) => howToStep(item, itemIndex + 1)),
    }))
    : (input.steps ?? []).map((item, index) => howToStep(item, index + 1));
  return {
    '@type': 'HowTo',
    name: input.name,
    ...(input.description ? { description: input.description } : {}),
    inLanguage: input.inLanguage,
    ...(input.dateModified ? { dateModified: input.dateModified } : {}),
    step,
  };
}

// Ready for /<lang>/faq/ in the next pass. Not mounted on a route yet.
export function faqPage(items: FaqEntry[], extra: { url?: string; inLanguage?: string; dateModified?: string } = {}) {
  return {
    '@type': 'FAQPage',
    ...(extra.url ? { url: extra.url } : {}),
    ...(extra.inLanguage ? { inLanguage: extra.inLanguage } : {}),
    ...(extra.dateModified ? { dateModified: extra.dateModified } : {}),
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };
}
