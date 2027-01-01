import type { PracticeSession } from './main-game';

type Entry = { term: string; detail: string; href?: string };

/** Creative Commons stories must name the translator, link the original and the licence, and say what changed. */
export function getSourceEntries({ meta }: PracticeSession): Entry[] {
  const { sourceAttribution, sourceUrl, authorOrigin, translator, license } = meta;
  return [
    { term: 'Source', detail: sourceAttribution, href: license && sourceUrl },
    { term: 'Origin', detail: authorOrigin },
    ...(translator ? [{ term: 'Translator', detail: translator }] : []),
    ...(license ? [{
      term: 'Licence',
      detail: `${license}, excerpt with simplified punctuation`,
      href: `https://creativecommons.org/licenses/by/${license.split(' ').at(-1)}/`,
    }] : []),
  ];
}

export function ContentReference(
  { entries }: Readonly<{ entries: Entry[] }>,
) {
  return (
    <details className="content-reference">
      <summary>Content reference</summary>
      <dl>
        {entries.map(({ term, detail, href }) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{href ? <a href={href} target="_blank" rel="noreferrer">{detail}</a> : detail}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
