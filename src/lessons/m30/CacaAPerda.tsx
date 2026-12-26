/*
 * Lesson 30.9: three homes with a weak signal. Plug the power meter at the
 * points of the route, shine the red-light pen and name the fault.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { POINTS, reading, ROUTE_FAULTS } from './rota';
import '../m00/widget.css';
import './m30.css';

export default function CacaAPerda() {
  const titleId = useId();
  const [at, setAt] = useState(0);
  const [measured, setMeasured] = useState<number[]>([]);
  const [vfl, setVfl] = useState(false);
  const [guess, setGuess] = useState('');
  const [checked, setChecked] = useState(false);
  const fault = ROUTE_FAULTS[at]!;
  const choose = (i: number) => {
    setAt(i);
    setMeasured([]);
    setVfl(false);
    setGuess('');
    setChecked(false);
  };

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Medidor de potência e caneta de luz</p>
        <h3 className="lw__title" id={titleId}>
          Onde a luz está se perdendo?
        </h3>
        <p className="lw__lead">
          Nas três casas a ONU recebe pouca luz, entre −26 e −30 dBm. Meça a potência ao longo do
          caminho, da caixa do poste até a ONU. Num caminho bom, a leitura cai menos de 1 dB em cada
          trecho.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Casa</legend>
          <div className="lw__choices">
            {ROUTE_FAULTS.map((_, i) => (
              <label key={i} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-casa`}
                  checked={at === i}
                  onChange={() => choose(i)}
                />
                Casa {i + 1}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="m30__rota">
          {POINTS.map((p, i) => (
            <div key={p} className="m30__card" data-ponto={i}>
              <span>
                <strong>{i + 1}.</strong> {p}
              </span>
              {measured.includes(i) ? (
                <span className="m30__visor" data-leitura={i}>
                  {formatNumber(reading(i, fault), 1)} dBm
                </span>
              ) : (
                <button
                  type="button"
                  className="lw__btn"
                  onClick={() => setMeasured([...measured, i])}
                >
                  Medir no ponto {i + 1}
                </button>
              )}
            </div>
          ))}
        </div>
        <div>
          <button type="button" className="lw__btn" disabled={vfl} onClick={() => setVfl(true)}>
            Ligar a caneta de luz vermelha na caixa do poste
          </button>
        </div>
        {vfl && (
          <p className="m30__card" data-vfl>
            {fault.vfl}
          </p>
        )}
        <label className="lw__field">
          <span className="lw__legend">Qual é o defeito da casa {at + 1}?</span>
          <select
            value={guess}
            onChange={(e) => {
              setGuess(e.target.value);
              setChecked(false);
            }}
          >
            <option value="">Escolha</option>
            {ROUTE_FAULTS.map((f) => (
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
                <strong>Isso, com {measured.length + (vfl ? 1 : 0)} medidas.</strong>{' '}
                {fault.explanation}
              </p>
            ) : (
              <p className="lw__status lw__status--danger">
                Ainda não. Procure o trecho em que a leitura cai muito de um ponto para o seguinte.
              </p>
            ))}
        </div>
      </div>
    </section>
  );
}
