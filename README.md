# Chaptyp (v0.5)

A free [Swahili typing test](https://chaptyp.astrojose.xyz) and typing practice with quotes from East African literature.

## SEO configuration

The default public origin is `https://chaptyp.astrojose.xyz`. If Vercel sets `VITE_SITE_URL`, use that same origin before building. It powers canonical URLs, social cards, structured data, the sitemap, and `robots.txt`.

```bash
cp .env.example .env
```

Enable Web Analytics and Speed Insights on the Chaptyp project in Vercel. The shared layout loads both integrations; after deploying, visit the site and check that the Vercel dashboards receive page views and Web Vitals.
