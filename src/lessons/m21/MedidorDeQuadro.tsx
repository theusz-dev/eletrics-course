/*
 * Lesson 21.5: turn circuits on, place the current transformer and compare the
 * monthly energy of each circuit. Logic in consumo.ts.
 * `<MedidorDeQuadro client:visible />`.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../../three/core/format';
import { CIRCUITOS, TENSAO, correnteLida, kwhPorMes, potenciaTotal, type Alicate } from './consumo';
import '../m00/widget.css';
import './m21.css';

export default function MedidorDeQuadro() {
  const id = useId();
  const [ligados, setLigados] = useState<string[]>(['geladeira', 'luz']);
  const [alicate, setAlicate] = useState<Alicate>('fase');
  const [limite, setLimite] = useState(7000);
  const corrente = correnteLida(ligados, alicate);
  const medida = corrente * TENSAO;
  const maior = Math.max(...CIRCUITOS.map(kwhPorMes));

  return (
    <section
      className="lw m21 breakout"
      data-corrente={Math.round(corrente * 10) / 10}
      aria-labelledby={`${id}-titulo`}
    >
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          O medidor no quadro
        </h3>
        <p className="lw__lead">Ligue os circuitos e veja o que o transformador de corrente lê.</p>
      </header>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          {CIRCUITOS.map((c) => (
            <label key={c.id} className="lw__check">
              <input
                type="checkbox"
                checked={ligados.includes(c.id)}
                onChange={(e) =>
                  setLigados((l) => (e.target.checked ? [...l, c.id] : l.filter((x) => x !== c.id)))
                }
              />
              <span>
                {c.nome}, {formatNumber(c.potencia)} W
              </span>
            </label>
          ))}
        </div>
        <label className="lw__field">
          <span>Onde o transformador abraça</span>
          <select value={alicate} onChange={(e) => setAlicate(e.target.value as Alicate)}>
            <option value="fase">Só o fio fase da entrada</option>
            <option value="fase-e-neutro">Fase e neutro juntos</option>
          </select>
        </label>
        <label className="lw__range">
          <span className="lw__range-head">
            <span>Avisar acima de</span>
            <strong>{formatNumber(limite)} W</strong>
          </span>
          <input
            type="range"
            min={1000}
            max={9000}
            step={500}
            value={limite}
            onChange={(e) => setLimite(Number(e.target.value))}
          />
        </label>
        <div
          className={`lw__status lw__status--${medida > limite ? 'danger' : 'ok'}`}
          role="status"
        >
          <span>
            <strong>
              Leitura: {formatNumber(Math.round(corrente * 10) / 10)} A, ou{' '}
              {formatNumber(Math.round(medida))} W.
            </strong>{' '}
            {alicate !== 'fase'
              ? `Os campos da ida e da volta se cancelam, embora a casa use ${formatNumber(potenciaTotal(ligados))} W.`
              : medida > limite
                ? 'Alerta: passou do limite escolhido.'
                : 'Dentro do limite.'}
          </span>
        </div>
        <div className="lw__output">
          <p className="lw__value-label">Energia típica por mês, por circuito</p>
          <ul className="m21__list">
            {CIRCUITOS.map((c) => (
              <li key={c.id} className="m21__item">
                <span>
                  {c.nome}: {formatNumber(Math.round(kwhPorMes(c)))} kWh
                </span>
                <span
                  className="m21__bar"
                  aria-hidden="true"
                  style={{ width: `${(kwhPorMes(c) / maior) * 100}%` }}
                />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
