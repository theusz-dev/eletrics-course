/*
 * Read-only terminal output for the M44 widgets: what a Python script
 * printed, or the traffic on the serial port and the instrument bus. Uses the
 * terminal look of the embedded track (embarcados.css).
 */
export interface LogLine {
  kind: 'in' | 'out' | 'err' | 'sys';
  text: string;
}

export default function LogView({ lines, label }: { lines: readonly LogLine[]; label: string }) {
  return (
    <div className="emb__term">
      <pre className="emb__term-log" aria-label={label} tabIndex={0} data-saida>
        {lines.map((l, i) => (
          <span key={i} className={l.kind === 'out' ? undefined : `emb__${l.kind}`}>
            {l.text}
            {'\n'}
          </span>
        ))}
      </pre>
    </div>
  );
}
