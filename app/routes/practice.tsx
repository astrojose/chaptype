import { Link, redirect, useLoaderData } from 'react-router';
import type { ClientLoaderFunctionArgs, LoaderFunctionArgs, MetaArgs } from 'react-router';

import { PracticeArena } from '../components/practice-arena';
import { buildPracticePath, DEFAULT_PRACTICE_MODE, loadPractice } from '../practice-session';
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL, buildMeta } from '../seo';

export function meta({ loaderData }: MetaArgs<typeof loader>) {
  const mode = loaderData?.mode;
  if (!mode) return [{ title: 'Practice mode not found · Chaptyp' }];

  return buildMeta({
    title: `Type ${mode.name} · Chaptyp`,
    description: mode.description,
    path: buildPracticePath(mode.id),
  });
}

function loadMode({ params, request }: Pick<LoaderFunctionArgs, 'params' | 'request'>) {
  if (params.mode === DEFAULT_PRACTICE_MODE) {
    return redirect(`/${new URL(request.url).search}`, 308);
  }

  return loadPractice(params.mode, request);
}

export function loader(args: LoaderFunctionArgs) {
  return loadMode(args);
}

// Later visits build the round in the browser, so switching does not wait for the server.
export function clientLoader(args: ClientLoaderFunctionArgs) {
  return loadMode(args);
}

export default function PracticeRoute() {
  const { mode, session } = useLoaderData<typeof loader>();

  const learningResourceSchema = {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name: mode.name,
    description: mode.description,
    url: `${SITE_URL}${buildPracticePath(mode.id)}`,
    image: DEFAULT_OG_IMAGE,
    inLanguage: session.meta.language,
    learningResourceType: 'Typing practice',
    educationalLevel: mode.metadata.difficulty,
    isPartOf: {
      '@type': 'WebApplication',
      name: SITE_NAME,
      url: SITE_URL,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(learningResourceSchema).replace(/</g, '\\u003c'),
        }}
      />
      <PracticeArena key={session.id} heading={mode.name} mode={mode} session={session} />
      {mode.id === 'swahili-quotes' && (
        <section className="practice-guide" aria-labelledby="about-quote-practice">
          <h2 id="about-quote-practice">Practice typing with Swahili quotations</h2>
          <p className="page-summary">
            Type poems, stories and speeches from writers and thinkers, including Mwalimu Julius
            Nyerere and Shaaban Robert. Choose Mashairi for poems, Hadithi for stories or Viongozi
            for leaders. When you finish, you’ll see the full passage with its title and author.
          </p>
          <p className="page-summary">
            For a timed vocabulary round, go back to the <Link to="/">Swahili typing test</Link>.
          </p>
        </section>
      )}
    </>
  );
}
