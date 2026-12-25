/*
 * Lesson 28.10: seven AM receivers with a fault each. Do the checks in the
 * order you choose, read the results and name the fault. Fewer checks, better.
 */
import { useId, useState } from 'react';
import { CHECKS, FAULTS, result } from './oficina';
import '../m00/widget.css';
import './m28.css';

/** Receiver number → fault, so the numbers do not give the answer away. */
const ORDER = [
  'sem-terra',
  'acoplamento-aberto',
  'diodo-aberto',
  'interferencia',
  'bateria-fraca',
  'cv-curto',
  'bobina-aberta',
];

export default function RadioNaoToca() {
  const titleId = useId();
  const [radio, setRadio] = useState(0);
  const [done, setDone] = useState<string[]>([]);
  const [guess, setGuess] = useState('');
  const [checked, setChecked] = useState(false);

  const fault = FAULTS.find((f) => f.id === ORDER[radio])!;
  const choose = (i: number) => {
    setRadio(i);
    setDone([]);
    setGuess('');
    setChecked(false);
  };

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Sete rádios com defeito
        </h3>
        <p className="lw__lead">
          Escolha as verificações na ordem que faria na bancada. Cada uma custa tempo: tente achar o
          defeito com o menor número delas.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Rádio</legend>
          <div className="lw__choices">
            {ORDER.map((_, i) => (
              <label key={i} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-radio`}
                  checked={radio === i}
                  onChange={() => choose(i)}
                />
                Rádio {i + 1}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="m28__card">
          <span>
            <strong>Queixa do cliente:</strong> {fault.symptom}
          </span>
        </p>
        <div className="lw__group">
          <span className="lw__legend">Verificações</span>
          <div className="m28__lista">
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
          <ol className="m28__registro" aria-live="polite">
            {done.map((id, i) => (
              <li key={id} className="m28__card" data-verificacao={id}>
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
          <span className="lw__legend">Qual é o defeito do rádio {radio + 1}?</span>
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
                Ainda não. Siga o sinal na ordem em que ele anda: antena e terra, circuito
                sintonizado, detector, capacitor de acoplamento, transistor e bateria.
              </p>
            ))}
        </div>
      </div>
    </section>
  );
}
