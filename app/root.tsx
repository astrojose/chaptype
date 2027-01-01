import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import React from 'react';
import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  NavLink,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
  useRouteError,
} from 'react-router';

import monoFontHref from '../src/fonts/jetbrains-mono-latin.woff2?url';
import sansFontHref from '../src/fonts/jost-latin.woff2?url';
import appStylesHref from './app.css?url';
import { CommandSourceContext } from './commands';
import { CommandPalette } from './components/command-palette';
import { applyThemeToggle, ThemeToggle } from './components/theme-toggle';
import { DEFAULT_DESCRIPTION, DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from './seo';

const JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: SITE_NAME,
  url: SITE_URL,
  description: DEFAULT_DESCRIPTION,
  image: DEFAULT_OG_IMAGE,
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Web',
  inLanguage: ['sw', 'en'],
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
};

function stripTrackingQuery<T extends { url: string }>(event: T): T {
  // Replay and mistake-practice URLs include round details that telemetry doesn't need.
  return { ...event, url: event.url.split(/[?#]/, 1)[0] };
}

export function links() {
  return [
    ...[sansFontHref, monoFontHref].map((href) => ({
      rel: 'preload',
      href,
      as: 'font',
      type: 'font/woff2',
      crossOrigin: 'anonymous',
    })),
    { rel: 'stylesheet', href: appStylesHref },
    { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/brand/favicon-16.png' },
    { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/brand/favicon-32.png' },
    { rel: 'icon', type: 'image/png', sizes: '48x48', href: '/brand/favicon-48.png' },
    { rel: 'apple-touch-icon', href: '/brand/apple-touch-icon.png' },
  ];
}

export function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [shortcut, setShortcut] = React.useState('⌘K');
  const commandSourceRef = React.useRef(null);
  const { pathname } = useLocation();

  React.useEffect(() => {
    if (!/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut('Ctrl K');
  }, []);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* No-flash theme: runs synchronously before CSS paints */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('theme')||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){}`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, '\\u003c') }}
        />
        <Meta />
        <Links />
      </head>
      <body>
        <a
          href="#main-content"
          className="skip-link"
          onClick={() => {
            document.getElementById('main-content')?.focus();
          }}
        >
          Skip to content
        </a>
        <div className="App">
          <header className="top-nav">
            <Link to="/" prefetch="intent" className="brand-mark" aria-label="Chaptyp home">
              <img className="logo-light" src="/brand/logo-light.svg" alt="" width="138" height="30" />
              <img className="logo-dark" src="/brand/logo-dark.svg" alt="" width="138" height="30" />
              <span className="brand-caption">Swahili typing</span>
            </Link>

            <div className="nav-actions">
              <nav aria-label="Primary navigation">
                <NavLink to="/sessions" prefetch="intent" className="text-action">Recent sessions</NavLink>
              </nav>
              <button
                type="button"
                className="text-action header-commands"
                aria-haspopup="dialog"
                aria-keyshortcuts="Meta+K Control+K"
                onClick={() => setPaletteOpen(true)}
              >
                Commands <kbd aria-hidden="true">{shortcut}</kbd>
              </button>
              <ThemeToggle onToggle={applyThemeToggle} />
            </div>
          </header>
          <main className="app-shell" id="main-content" tabIndex={-1}>
            <CommandSourceContext.Provider value={commandSourceRef}>{children}</CommandSourceContext.Provider>
          </main>
          <footer className="site-footer">
            <button
              type="button"
              className="footer-commands"
              aria-haspopup="dialog"
              onClick={() => setPaletteOpen(true)}
            >
              Commands
            </button>
            <Link to="/practice" prefetch="intent">Practice modes</Link>
            <Link to="/about" prefetch="intent">About</Link>
            <a href="https://github.com/astrojose/chaptype" target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href="https://instagram.com/chaptyp" target="_blank" rel="noreferrer">
              Instagram
            </a>
            <p>&copy; Chaptyp, {new Date().getFullYear()}</p>
          </footer>
        </div>
        <CommandSourceContext.Provider value={commandSourceRef}>
          <CommandPalette open={paletteOpen} setOpen={setPaletteOpen} onToggleTheme={applyThemeToggle} />
        </CommandSourceContext.Provider>
        <ScrollRestoration />
        <Scripts />
        <Analytics route={pathname} path={pathname} beforeSend={stripTrackingQuery} />
        <SpeedInsights route={pathname} beforeSend={stripTrackingQuery} />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : 'An unexpected routing error occurred.';

  return (
    <section className="page state-page">
      <p className="eyebrow">Route error</p>
      <h1>{message}</h1>
      <p className="page-summary">
        Refresh the app or return home to continue practicing.
      </p>
      <Link className="primary-action" to="/">
        Return home
      </Link>
    </section>
  );
}
