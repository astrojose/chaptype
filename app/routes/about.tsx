import { Link } from 'react-router';

import { buildMeta } from '../seo';

export function meta() {
  return buildMeta({
    title: 'About · Chaptyp',
    description: 'Chaptyp is a typing trainer built around Swahili — not a language course bolted onto typing drills.',
    path: '/about',
  });
}

export default function AboutRoute() {
  return (
    <section className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">About</p>
          <h1>Built for Swahili-first typing practice.</h1>
        </div>
      </header>

      <div className="about-body">
        <p className="page-summary">
          Chaptyp is a typing trainer built around Swahili — not a language course bolted
          onto a generic typing test. Each session uses real vocabulary and authentic
          quotations so you build typing speed and language muscle at the same time.
        </p>
        <p className="page-summary">
          The word list draws from high-frequency Swahili vocabulary. The quotes are
          sourced from East African literature and thinkers including Mwalimu Julius
          Nyerere and Shaaban Robert.
        </p>
      </div>

      <Link className="primary-action" to="/">
        Start practicing
      </Link>
    </section>
  );
}