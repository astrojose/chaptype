import { getPracticeModes } from '../../src/content/practiceContent';
import { buildPracticePath, DEFAULT_PRACTICE_MODE } from '../practice-session';
import { SITE_URL } from '../seo';

export function loader() {
  const staticPaths = ['/', '/practice', '/about'];
  const practicePaths = getPracticeModes()
    .filter(({ id }) => id !== DEFAULT_PRACTICE_MODE)
    .map(({ id }) => buildPracticePath(id));
  const paths = [...staticPaths, ...practicePaths];

  const urls = paths
    .map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`)
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
