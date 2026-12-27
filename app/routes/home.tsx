import { useLoaderData } from 'react-router';
import type { LoaderFunctionArgs } from 'react-router';

import { PracticeArena } from '../components/practice-arena';
import { loadPractice } from '../practice-session';
import { buildMeta } from '../seo';

export function meta() {
  return buildMeta({
    title: 'Chaptyp — Swahili-first typing practice',
    description: 'Build speed and vocabulary at once with typing drills built around Swahili words, sentences, and texts.',
    path: '/',
  });
}

export function loader({ request }: LoaderFunctionArgs) {
  return loadPractice('swahili-words', request);
}

export default function HomeRoute() {
  const { mode, session } = useLoaderData<typeof loader>();

  return <PracticeArena key={session.id} mode={mode} session={session} />;
}
