/*
 * A short C listing with one or more highlighted lines, shared by the
 * embedded systems track. Plain text (no syntax colors) so it reads the same
 * in both themes; `on` marks the running line, `bad` a line with a bug.
 */
export interface CodeListingProps {
  code: string;
  label: string;
  on?: readonly number[];
  bad?: readonly number[];
}

export default function CodeListing({ code, label, on = [], bad = [] }: CodeListingProps) {
  const lines = code.replace(/\n$/, '').split('\n');
  return (
    <pre className="emb__code" tabIndex={0} aria-label={label}>
      <code>
        {lines.map((l, i) => {
          const n = i + 1;
          const cls = bad.includes(n)
            ? 'emb__line emb__line--bad'
            : on.includes(n)
              ? 'emb__line emb__line--on'
              : 'emb__line';
          return (
            <span key={i} className={cls} data-line={n}>
              {l || ' '}
            </span>
          );
        })}
      </code>
    </pre>
  );
}
