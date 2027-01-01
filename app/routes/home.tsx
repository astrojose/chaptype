import { Link, useLoaderData } from 'react-router';
import type { ClientLoaderFunctionArgs, LoaderFunctionArgs } from 'react-router';

import { PracticeArena } from '../components/practice-arena';
import { DEFAULT_PRACTICE_MODE, loadPractice } from '../practice-session';
import { SITE_NAME, SITE_URL, buildMeta } from '../seo';

const heading = 'Swahili Typing Test';
const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: `${SITE_URL}/`,
};

export function meta() {
  return buildMeta({
    title: `${heading} · ${SITE_NAME}`,
    path: '/',
  });
}

export function loader({ request }: LoaderFunctionArgs) {
  return loadPractice(DEFAULT_PRACTICE_MODE, request);
}

// Later visits build the round in the browser, so switching does not wait for the server.
export function clientLoader({ request }: ClientLoaderFunctionArgs) {
  return loadPractice(DEFAULT_PRACTICE_MODE, request);
}

export default function HomeRoute() {
  const { mode, session } = useLoaderData<typeof loader>();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema).replace(/</g, '\\u003c') }}
      />
      <PracticeArena key={session.id} heading={heading} mode={mode} session={session} />
      <section className="practice-guide" aria-labelledby="how-to-play">
        <h2 id="how-to-play">How to take the Swahili typing test</h2>
        <p className="page-summary">
          Choose a 30- or 60-second test, or type a set of 25 or 50 common Kiswahili words.
          Start typing the first word to begin. Press Space after each word and Backspace
          to correct mistakes before moving on. You can take the test without an account.
        </p>
        <h3>What do WPM and accuracy mean?</h3>
        <p className="page-summary">
          Words per minute (WPM) measures your typing speed, counting every five credited
          characters as one word. Accuracy is the percentage of recorded keystrokes that
          matched the text. Compare scores from the same round length to track your progress.
        </p>
        <p className="page-summary">
          Ready for longer passages? <Link to="/practice/swahili-quotes">Practice typing Swahili quotes</Link> from
          East African literature.
        </p>
      </section>
    </>
  );
}
