/*
 * A short C listing with one or more highlighted lines, shared by the
 * embedded systems track, with line numbers and syntax colors (realce.ts) that
 * follow the theme. `on` marks the running line, `bad` a line with a bug.
 */
import { Fragment, useMemo } from 'react';
import { tokenize } from './realce';

export interface CodeListingProps {
  code: string;
  label: string;
  on?: readonly number[];
  bad?: readonly number[];
}

export default function CodeListing({ code, label, on = [], bad = [] }: CodeListingProps) {
  const lines = useMemo(() => tokenize(code.replace(/\n$/, '').split('\n')), [code]);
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
              {l.length === 0
                ? ' '
                : l.map((t, k) =>
                    t.kind === 'texto' ? (
                      <Fragment key={k}>{t.text}</Fragment>
                    ) : (
                      <span key={k} className={`emb__tk-${t.kind}`}>
                        {t.text}
                      </span>
                    ),
                  )}
            </span>
          );
        })}
      </code>
    </pre>
  );
}
