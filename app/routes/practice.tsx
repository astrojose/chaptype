import React from 'react';
import { useLoaderData } from 'react-router';
import type { LoaderFunctionArgs, MetaArgs } from 'react-router';

import { MainGame } from '../components/main-game';
import type { PracticeMode, PracticeSession } from '../components/main-game';
import { getPracticeMode, getPracticeSession } from '../../src/content/practiceContent';
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL, buildMeta } from '../seo';

export function meta({ loaderData, params }: MetaArgs<typeof loader>) {
  const mode = loaderData?.mode;
  return buildMeta({
    title: mode ? `${mode.name} · Chaptyp` : 'Practice · Chaptyp',
    description: mode?.description,
    path: `/practice/${params.mode ?? ''}`,
  });
}

export function loader({ params }: LoaderFunctionArgs) {
  const modeId = params.mode;
  if (!modeId) throw new Response('Not Found', { status: 404 });

  const mode = getPracticeMode(modeId) as PracticeMode | null;
  if (!mode) throw new Response('Practice mode not found', { status: 404 });

  const session = getPracticeSession(mode.id) as PracticeSession | null;
  if (!session) throw new Response('No session available for this mode', { status: 404 });

  return { mode, session };
}

export default function PracticeRoute() {
  const { mode, session: loaderSession } = useLoaderData<typeof loader>();

  // Restart increments this; a new client-side session is generated on each restart.
  const [restartVersion, setRestartVersion] = React.useState(0);
  const [restartSession, setRestartSession] = React.useState<PracticeSession | null>(null);
  const session = restartSession ?? loaderSession;

  function handleRestart() {
    const nextSession = getPracticeSession(mode.id) as PracticeSession | null;
    if (nextSession) {
      const nextVersion = restartVersion + 1;
      setRestartVersion(nextVersion);
      setRestartSession({ ...nextSession, id: `${nextSession.id}-r${nextVersion}` });
    }
  }

  const learningResourceSchema = {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name: mode.name,
    description: mode.description,
    url: `${SITE_URL}/practice/${mode.id}`,
    image: DEFAULT_OG_IMAGE,
    inLanguage: mode.metadata.language.toLowerCase(),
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
      <MainGame
        key={session.id}
        mode={mode}
        session={session}
        onRestart={handleRestart}
      />
    </>
  );
}