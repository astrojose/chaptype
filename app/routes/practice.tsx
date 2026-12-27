import { useLoaderData } from 'react-router';
import type { LoaderFunctionArgs, MetaArgs } from 'react-router';

import { PracticeArena } from '../components/practice-arena';
import { loadPractice } from '../practice-session';
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL, buildMeta } from '../seo';

export function meta({ loaderData, params }: MetaArgs<typeof loader>) {
  const mode = loaderData?.mode;
  return buildMeta({
    title: mode ? `${mode.name} · Chaptyp` : 'Practice · Chaptyp',
    description: mode?.description,
    path: `/practice/${params.mode ?? ''}`,
  });
}

export function loader({ params, request }: LoaderFunctionArgs) {
  return loadPractice(params.mode, request);
}

export default function PracticeRoute() {
  const { mode, session } = useLoaderData<typeof loader>();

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
      <PracticeArena key={session.id} mode={mode} session={session} />
    </>
  );
}