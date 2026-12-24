/*
 * Lesson 23.7: where the power of an amplifier goes in classes A, AB and D,
 * and how hot the output transistors get with each heatsink.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import Faixa from '../m17/Faixa';
import { MAX_JUNCTION, stage, type Class } from './dissipacao';
import '../m00/widget.css';
import './m23.css';

const CLASSES: { id: Class; label: string }[] = [
  { id: 'a', label: 'Classe A' },
  { id: 'ab', label: 'Classe AB' },
  { id: 'd', label: 'Classe D' },
];
const HEATSINKS: { value: string; label: string }[] = [
  { value: '', label: 'Sem dissipador' },
  { value: '12', label: 'Pequeno (12 °C/W)' },
  { value: '6', label: 'Médio (6 °C/W)' },
  { value: '3', label: 'Grande (3 °C/W)' },
  { value: '1', label: 'Muito grande (1 °C/W)' },
];
const n = (v: number, d = 1) => formatNumber(v, d);

export default function CalorNoAmplificador() {
  const id = useId();
  const [classe, setClasse] = useState<Class>('ab');
  const [vcc, setVcc] = useState(24);
  const [output, setOutput] = useState(20);
  const [heatsink, setHeatsink] = useState('3');
  const r = stage({
    classe,
    vcc,
    output,
    heatsink: heatsink === '' ? null : Number(heatsink),
    ambient: 25,
  });
  const status = r.junction > MAX_JUNCTION ? 'danger' : r.junction > 100 ? 'warn' : 'ok';
  const share = (r.output / r.supply) * 100;

  return (
    <section className="lw" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Calor</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Para onde vai a potência
        </h3>
        <p className="lw__lead">
          Alto-falante de 8 Ω, fonte simétrica e um tom contínuo. Ambiente a 25 °C.
        </p>
      </header>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Classe</legend>
          <div className="lw__choices">
            {CLASSES.map((c) => (
              <label key={c.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${id}-classe`}
                  checked={classe === c.id}
                  onChange={() => setClasse(c.id)}
                />
                {c.label}
              </label>
            ))}
          </div>
        </fieldset>
        <Faixa
          label="Fonte simétrica"
          value={vcc}
          shown={`±${vcc} V`}
          spoken={`mais ou menos ${vcc} volts`}
          min={9}
          max={35}
          step={1}
          onChange={setVcc}
        />
        <Faixa
          label="Potência no alto-falante"
          value={output}
          shown={`${n(r.output)} W`}
          min={0}
          max={70}
          step={0.5}
          onChange={setOutput}
        />
        <div className="lw__field">
          <label htmlFor={`${id}-dissipador`}>Dissipador</label>
          <select
            id={`${id}-dissipador`}
            value={heatsink}
            onChange={(e) => setHeatsink(e.target.value)}
          >
            {HEATSINKS.map((h) => (
              <option key={h.value} value={h.value}>
                {h.label}
              </option>
            ))}
          </select>
        </div>
        <div className="lw__output" aria-live="polite">
          <div
            className="calor-barra"
            role="img"
            aria-label={`${n(share, 0)} % vai para o alto-falante e ${n(100 - share, 0)} % vira calor`}
          >
            <span className="calor-barra__som" style={{ width: `${share}%` }} />
          </div>
          <div className="db-values">
            <div>
              <span className="lw__value-label">Tirado da fonte</span>
              <span className="lw__value">{n(r.supply)} W</span>
            </div>
            <div>
              <span className="lw__value-label">Vira calor</span>
              <span className="lw__value">{n(r.heat)} W</span>
            </div>
            <div>
              <span className="lw__value-label">Rendimento</span>
              <span className="lw__value">{n(r.efficiency * 100, 0)} %</span>
            </div>
            <div>
              <span className="lw__value-label">Junção do transistor</span>
              <span className="lw__value">
                {r.junction > 300 ? 'mais de 300' : n(r.junction, 0)} °C
              </span>
            </div>
          </div>
          {output > r.maxOutput && (
            <p className="lw__note">
              Com ±{vcc} V, uma senoide chega no máximo a {n(r.maxOutput)} W em 8 Ω. Acima disso ela
              ceifa.
            </p>
          )}
          <p className={`lw__status lw__status--${status}`}>
            <span className="lw__status-dot" aria-hidden="true" />
            {status === 'danger'
              ? `Passa dos ${MAX_JUNCTION} °C da junção: o transistor queima.`
              : status === 'warn'
                ? 'Funciona, mas quente: o dissipador queima o dedo e a vida do transistor encurta.'
                : 'Temperatura segura para a junção.'}
          </p>
        </div>
      </div>
    </section>
  );
}
