/*
 * A serial terminal: the student types a line, `onLine` answers with the
 * lines the board would print. Shared by the embedded systems track.
 */
import { useId, useRef, useState, type FormEvent } from 'react';

export interface TermLine {
  kind: 'in' | 'out' | 'err' | 'sys';
  text: string;
}

export interface SerialTerminalProps {
  label: string;
  onLine: (line: string) => TermLine[];
  intro?: TermLine[];
  placeholder?: string;
  /** Changing the key clears the log (new firmware loaded). */
  resetKey?: string;
}

export default function SerialTerminal(props: SerialTerminalProps) {
  return <Terminal key={props.resetKey ?? 'term'} {...props} />;
}

function Terminal({ label, onLine, intro = [], placeholder }: SerialTerminalProps) {
  const inputId = useId();
  const [log, setLog] = useState<TermLine[]>(intro);
  const [text, setText] = useState('');
  const logRef = useRef<HTMLPreElement>(null);

  function send(e: FormEvent) {
    e.preventDefault();
    const line = text;
    setText('');
    setLog((l) => [...l, { kind: 'in', text: `> ${line}` }, ...onLine(line)]);
    requestAnimationFrame(() => {
      if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
    });
  }

  return (
    <div className="emb__term">
      <pre
        className="emb__term-log"
        ref={logRef}
        aria-live="polite"
        aria-label={label}
        data-terminal
      >
        {log.map((l, i) => (
          <span key={i} className={l.kind === 'out' ? undefined : `emb__${l.kind}`}>
            {l.text}
            {'\n'}
          </span>
        ))}
      </pre>
      <form onSubmit={send}>
        <label className="lw__sr" htmlFor={inputId}>
          Linha para enviar pela serial
        </label>
        <input
          id={inputId}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        <button type="submit">Enviar</button>
      </form>
    </div>
  );
}
