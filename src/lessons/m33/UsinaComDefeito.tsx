/*
 * Lesson 33.10: seven micro hydro plants with a problem each. Do the checks
 * in the order you choose, read the results and name the problem. Fewer
 * checks, better.
 */
import { useId, useState } from 'react';
import { CHECKS, FAULTS, result } from './oficina';
import '../m00/widget.css';
import './m33.css';

/** Plant number → fault, so the numbers do not give the answer away. */
const ORDER = [
  'grade-entupida',
  'sobrecarga',
  'lastro-aberto',
  'correia',
  'sem-excitacao',
  'mancal',
  'ar-no-tubo',
];

export default function UsinaComDefeito() {
  const titleId = useId();
  const [plant, setPlant] = useState(0);
  const [done, setDone] = useState<string[]>([]);
  const [guess, setGuess] = useState('');
  const [checked, setChecked] = useState(false);

  const fault = FAULTS.find((f) => f.id === ORDER[plant])!;
  const choose = (i: number) => {
    setPlant(i);
    setDone([]);
    setGuess('');
    setChecked(false);
  };

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Sete microcentrais com problema
        </h3>
        <p className="lw__lead">
          Escolha as verificações na ordem que faria no sítio. Cada uma custa tempo e caminhada:
          tente achar o problema com o menor número delas.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Microcentral</legend>
          <div className="lw__choices">
            {ORDER.map((_, i) => (
              <label key={i} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-usina`}
                  checked={plant === i}
                  onChange={() => choose(i)}
                />
                Sítio {i + 1}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="m33__card">
          <span>
            <strong>O que o dono conta:</strong> {fault.symptom}
          </span>
        </p>
        <div className="lw__group">
          <span className="lw__legend">Verificações</span>
          <div className="m33__lista">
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
          <ol className="m33__registro" aria-live="polite">
            {done.map((id, i) => (
              <li key={id} className="m33__card" data-verificacao={id}>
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
          <span className="lw__legend">Qual é o problema do sítio {plant + 1}?</span>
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
                Ainda não. Siga a energia na ordem em que ela anda: a água na tomada e no tubo, a
                pressão na turbina, as rotações, a tensão e a frequência no quadro, e o lastro.
              </p>
            ))}
        </div>
      </div>
    </section>
  );
}
