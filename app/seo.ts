const configuredSiteUrl = import.meta.env.VITE_SITE_URL;

export const SITE_URL = (configuredSiteUrl || 'https://chaptyp.astrojose.xyz').replace(/\/$/, '');
export const SITE_NAME = 'Chaptyp';
export const DEFAULT_TITLE = 'Chaptyp';
export const DEFAULT_DESCRIPTION =
  'Take a free Swahili typing test with everyday Kiswahili words. Choose a timed or word-count round and see your typing speed (WPM) and accuracy.';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/brand/og-image.png`;

type MetaOptions = {
  title: string;
  description?: string;
  path: string;
  image?: string;
  noIndex?: boolean;
};

export function buildMeta({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  image = DEFAULT_OG_IMAGE,
  noIndex,
}: MetaOptions) {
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
    { property: 'og:image', content: image },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: image },
  ];

  if (noIndex) {
    tags.push({ name: 'robots', content: 'noindex, nofollow' });
  }

  return tags;
}
