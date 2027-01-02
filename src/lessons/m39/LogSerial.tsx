/*
 * A read-only serial log (what the board printed), with the same look as the
 * track terminal. Lines starting with "!" are errors, with "(" notes.
 */
export default function LogSerial({ lines, label }: { lines: readonly string[]; label: string }) {
  return (
    <div className="emb__term">
      <pre className="emb__term-log" aria-live="polite" aria-label={label} tabIndex={0} data-log>
        {lines.map((l, i) => {
          const err = l.startsWith('!');
          const note = l.startsWith('(');
          return (
            <span key={i} className={err ? 'emb__err' : note ? 'emb__sys' : undefined}>
              {(err ? l.slice(1) : l) || ' '}
              {'\n'}
            </span>
          );
        })}
      </pre>
    </div>
  );
}
