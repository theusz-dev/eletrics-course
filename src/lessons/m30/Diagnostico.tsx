/*
 * Shared view of the module 30 diagnosis exercises: pick a case, run the
 * checks in the order you choose, name the fault. Fewer checks, better.
 */
import { useId, useState } from 'react';
import '../m00/widget.css';
import './m30.css';

export interface DiagnosticoProps {
  kicker: string;
  title: string;
  lead: string;
  /** "Casa", "Aparelho": the radio buttons read "Casa 1", "Casa 2"… */
  item: string;
  cases: { id: string; symptom: string; explanation: string }[];
  checks: { id: string; label: string }[];
  result: (caseIndex: number, check: string) => string;
  options: { id: string; label: string }[];
  /** Shown on a wrong answer. */
  hint: string;
}

export default function Diagnostico(p: DiagnosticoProps) {
  const titleId = useId();
  const [at, setAt] = useState(0);
  const [done, setDone] = useState<string[]>([]);
  const [guess, setGuess] = useState('');
  const [checked, setChecked] = useState(false);
  const c = p.cases[at]!;
  const choose = (i: number) => {
    setAt(i);
    setDone([]);
    setGuess('');
    setChecked(false);
  };

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">{p.kicker}</p>
        <h3 className="lw__title" id={titleId}>
          {p.title}
        </h3>
        <p className="lw__lead">{p.lead}</p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">{p.item}</legend>
          <div className="lw__choices">
            {p.cases.map((_, i) => (
              <label key={i} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-caso`}
                  checked={at === i}
                  onChange={() => choose(i)}
                />
                {p.item} {i + 1}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="m30__card">
          <span>
            <strong>Queixa:</strong> {c.symptom}
          </span>
        </p>
        <div className="lw__group">
          <span className="lw__legend">Verificações</span>
          <div className="m30__lista">
            {p.checks.map((k) => (
              <button
                key={k.id}
                type="button"
                className="lw__btn"
                disabled={done.includes(k.id)}
                onClick={() => setDone([...done, k.id])}
              >
                {k.label}
              </button>
            ))}
          </div>
        </div>
        {done.length > 0 && (
          <ol className="m30__passos" aria-live="polite">
            {done.map((id, i) => (
              <li key={id} className="m30__card" data-verificacao={id}>
                <span>
                  <strong>
                    {i + 1}. {p.checks.find((k) => k.id === id)!.label}:
                  </strong>{' '}
                  {p.result(at, id)}
                </span>
              </li>
            ))}
          </ol>
        )}
        <label className="lw__field">
          <span className="lw__legend">
            Qual é o problema? ({p.item.toLowerCase()} {at + 1})
          </span>
          <select
            value={guess}
            onChange={(e) => {
              setGuess(e.target.value);
              setChecked(false);
            }}
          >
            <option value="">Escolha</option>
            {p.options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <div>
          <button
            type="button"
            className="lw__btn"
            disabled={!guess}
            onClick={() => setChecked(true)}
          >
            Conferir
          </button>
        </div>
        <div role="status">
          {checked &&
            (guess === c.id ? (
              <p className="lw__status lw__status--ok">
                <strong>
                  Isso, com {done.length} {done.length === 1 ? 'verificação' : 'verificações'}.
                </strong>{' '}
                {c.explanation}
              </p>
            ) : (
              <p className="lw__status lw__status--danger">{p.hint}</p>
            ))}
        </div>
      </div>
    </section>
  );
}
