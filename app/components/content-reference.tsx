export function ContentReference(
  { entries }: Readonly<{ entries: { term: string; detail: string }[] }>,
) {
  return (
    <details className="content-reference">
      <summary>Content reference</summary>
      <dl>
        {entries.map(({ term, detail }) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
