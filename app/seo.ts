export const SITE_URL = 'https://chaptype-eta.vercel.app';
export const SITE_NAME = 'Chaptyp';
export const DEFAULT_TITLE = 'Chaptyp';
export const DEFAULT_DESCRIPTION = 'Swahili-first typing practice. Build speed and vocabulary at once.';

type MetaOptions = {
  title: string;
  description?: string;
  path: string;
  noIndex?: boolean;
};

export function buildMeta({ title, description = DEFAULT_DESCRIPTION, path, noIndex }: MetaOptions) {
  const url = `${SITE_URL}${path}`;

  const tags: Array<Record<string, string>> = [
    { title },
    { name: 'description', content: description },
    { tagName: 'link', rel: 'canonical', href: url },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: SITE_NAME },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:url', content: url },
    { name: 'twitter:card', content: 'summary' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
  ];

  if (noIndex) {
    tags.push({ name: 'robots', content: 'noindex, nofollow' });
  }

  return tags;
}
