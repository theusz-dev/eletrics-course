/*
 * Lesson 36.10: seven calls from people without light (or with strange
 * light). Do the checks a resident can do safely, in the order you choose,
 * and say what happened. Fewer checks, better.
 */
import { useId, useState } from 'react';
import { CHECKS, OUTAGES, result } from './apagao';
import '../m00/widget.css';
import './m36.css';

/** Call number → case, so the numbers do not give the answer away. */
const ORDER = [
  'elo-fusivel',
  'geral-da-casa',
  'religamento-bloqueado',
  'neutro',
  'falta-de-fase',
  'regional',
  'piscou',
];

export default function ApagaoNaRua() {
  const titleId = useId();
  const [call, setCall] = useState(0);
  const [done, setDone] = useState<string[]>([]);
  const [guess, setGuess] = useState('');
  const [checked, setChecked] = useState(false);
  const outage = OUTAGES.find((o) => o.id === ORDER[call])!;
  const choose = (i: number) => {
    setCall(i);
    setDone([]);
    setGuess('');
    setChecked(false);
  };

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Sete chamados de quem ficou sem luz
        </h3>
        <p className="lw__lead">
          Você atende o telefone de um amigo que ficou sem energia. Peça as verificações que ele
          pode fazer com segurança, na ordem que achar melhor, e diga o que aconteceu.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Chamado</legend>
          <div className="lw__choices">
            {ORDER.map((_, i) => (
              <label key={i} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-chamado`}
                  checked={call === i}
                  onChange={() => choose(i)}
                />
                Chamado {i + 1}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="m36__card">
          <span>
            <strong>O que ele conta:</strong> {outage.symptom}
          </span>
        </p>
        <div className="lw__group">
          <span className="lw__legend">Verificações</span>
          <div className="m36__lista">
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
          <ol className="m36__registro" aria-live="polite">
            {done.map((id, i) => (
              <li key={id} className="m36__card" data-verificacao={id}>
                <span>
                  <strong>
                    {i + 1}. {CHECKS.find((c) => c.id === id)!.label}:
                  </strong>{' '}
                  {result(outage, id)}
                </span>
              </li>
            ))}
          </ol>
        )}
        <label className="lw__field">
          <span className="lw__legend">O que aconteceu no chamado {call + 1}?</span>
          <select
            value={guess}
            onChange={(e) => {
              setGuess(e.target.value);
              setChecked(false);
            }}
          >
            <option value="">Escolha</option>
            {OUTAGES.map((o) => (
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
            (guess === outage.id ? (
              <div className="lw__status lw__status--ok">
                <p>
                  <strong>
                    Isso, com {done.length} {done.length === 1 ? 'verificação' : 'verificações'}.
                  </strong>{' '}
                  {outage.explanation}
                </p>
                <p>
                  <strong>O que fazer:</strong> {outage.action}
                </p>
              </div>
            ) : (
              <p className="lw__status lw__status--danger">
                Ainda não. Comece pelo tamanho do problema: é só a casa, a rua, o bairro ou a
                cidade? Depois procure o primeiro ponto, de fora para dentro, em que a energia some.
              </p>
            ))}
        </div>
      </div>
    </section>
  );
}
