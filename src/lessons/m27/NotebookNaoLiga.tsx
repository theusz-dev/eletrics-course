/*
 * Lesson 27.10: six laptops that do not turn on. Do the checks in the order
 * you choose, read the results and name the fault. Fewer checks, better.
 */
import { useId, useState } from 'react';
import { CHECKS, FAULTS, result } from './notebook';
import '../m00/widget.css';
import './m27.css';

/** Laptop number → fault, so the numbers do not give the answer away. */
const ORDER = ['alw', 'memoria', 'carregador', 'bios', 'curto', 'botao'];

export default function NotebookNaoLiga() {
  const titleId = useId();
  const [laptop, setLaptop] = useState(0);
  const [done, setDone] = useState<string[]>([]);
  const [guess, setGuess] = useState('');
  const [checked, setChecked] = useState(false);

  const fault = FAULTS.find((f) => f.id === ORDER[laptop])!;
  const choose = (i: number) => {
    setLaptop(i);
    setDone([]);
    setGuess('');
    setChecked(false);
  };

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Seis notebooks que não ligam
        </h3>
        <p className="lw__lead">
          Escolha as verificações na ordem que faria na bancada. Cada uma custa tempo: tente achar o
          defeito com o menor número delas.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Notebook</legend>
          <div className="lw__choices">
            {ORDER.map((_, i) => (
              <label key={i} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-notebook`}
                  checked={laptop === i}
                  onChange={() => choose(i)}
                />
                Notebook {i + 1}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="m27__card">
          <span>
            <strong>Queixa do cliente:</strong> {fault.symptom}
          </span>
        </p>
        <div className="lw__group">
          <span className="lw__legend">Verificações</span>
          <div className="m27__lista">
            {CHECKS.map((c) => (
              <button
                key={c.id}
                type="button"
                className="lw__btn"
                disabled={done.includes(c.id)}
                onClick={() => setDone([...done, c.id])}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
        {done.length > 0 && (
          <ol className="m27__missoes" aria-live="polite">
            {done.map((id, i) => (
              <li key={id} className="m27__card" data-verificacao={id}>
                <span>
                  <strong>
                    {i + 1}. {CHECKS.find((c) => c.id === id)!.label}:
                  </strong>{' '}
                  {result(fault, id)}
                </span>
              </li>
            ))}
          </ol>
        )}
        <label className="lw__field">
          <span className="lw__legend">Qual é o defeito do notebook {laptop + 1}?</span>
          <select
            value={guess}
            onChange={(e) => {
              setGuess(e.target.value);
              setChecked(false);
            }}
          >
            <option value="">Escolha</option>
            {FAULTS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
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
            (guess === fault.id ? (
              <p className="lw__status lw__status--ok">
                <strong>
                  Isso, com {done.length} {done.length === 1 ? 'verificação' : 'verificações'}.
                </strong>{' '}
                {fault.explanation}
              </p>
            ) : (
              <p className="lw__status lw__status--danger">
                Ainda não. Siga a ordem da energia: carregador, linha de entrada, linhas sempre
                ligadas, botão, e só então o que acontece depois de apertar.
              </p>
            ))}
        </div>
      </div>
    </section>
  );
}
