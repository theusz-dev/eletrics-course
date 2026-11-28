/*
 * Lesson 17.3: size a LED strip with its supply, cable and dimmer. The
 * drawing shows the strip lit with the brightness falling along it, scaled
 * by the dimmer (the PWM duty cycle). Model in ./fita-led.ts.
 */
import { useId, useMemo, useState, type CSSProperties } from 'react';
import { formatNumber } from '../m00/formato';
import Faixa from './Faixa';
import { size, type StripSetup } from './fita-led';
import '../m00/widget.css';
import './m17.css';

const W_PER_M = [4.8, 9.6, 14.4, 19.2];
const SECTIONS = [0.5, 0.75, 1, 1.5, 2.5];
const n = (v: number, d = 1) => formatNumber(Number(v.toFixed(d)));
const pct = (v: number) => `${Math.round(v * 100)} %`;

export default function CalculadoraFitaLed() {
  const id = useId();
  const [s, setS] = useState<StripSetup>({
    voltage: 12,
    wattsPerMeter: 14.4,
    length: 5,
    cableLength: 3,
    cableSection: 0.75,
    duty: 1,
    bothEnds: false,
  });
  const set = <K extends keyof StripSetup>(k: K, v: StripSetup[K]) =>
    setS((o) => ({ ...o, [k]: v }));
  const r = useMemo(() => size(s), [s]);
  const a = 0.15 + 0.85 * r.startBrightness * s.duty;
  const b = 0.15 + 0.85 * r.endBrightness * s.duty;
  const middle = s.bothEnds ? b : (a + b) / 2;
  const end = s.bothEnds ? a : b;
  const warn = r.endBrightness < 0.8;

  return (
    <section className="lw fita" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Projeto</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Fita de LED, fonte e dimmer
        </h3>
        <p className="lw__lead">
          Escolha a fita, o cabo e o dimmer. Veja a fonte que precisa e quanto do brilho chega à
          outra ponta.
        </p>
      </header>
      <div
        className="fita__desenho"
        role="img"
        aria-label={`Fita de ${n(s.length)} m acesa: ${pct(r.startBrightness * s.duty)} do brilho no começo e ${pct(r.endBrightness * s.duty)} no fim.`}
        style={
          {
            '--fita-a': a,
            '--fita-m': middle,
            '--fita-b': end,
          } as CSSProperties
        }
      >
        <span className="fita__fonte">Fonte {s.voltage} V</span>
        <span className="fita__cabo" />
        <span className="fita__tira">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} className="fita__led" />
          ))}
        </span>
        {s.bothEnds && <span className="fita__cabo fita__cabo--volta" />}
      </div>
      <div className="lw__body m17-duas">
        <div className="lw__controls">
          <fieldset className="lw__group">
            <legend className="lw__legend">Tensão da fita</legend>
            <div className="lw__choices">
              {([12, 24] as const).map((v) => (
                <label key={v} className="lw__choice">
                  <input
                    type="radio"
                    name={`${id}-v`}
                    checked={s.voltage === v}
                    onChange={() => set('voltage', v)}
                  />
                  {v} V
                </label>
              ))}
            </div>
          </fieldset>
          <div className="lw__field">
            <label htmlFor={`${id}-wm`}>Potência da fita</label>
            <select
              id={`${id}-wm`}
              value={s.wattsPerMeter}
              onChange={(e) => set('wattsPerMeter', Number(e.target.value))}
            >
              {W_PER_M.map((w) => (
                <option key={w} value={w}>
                  {n(w)} W/m
                </option>
              ))}
            </select>
          </div>
          <Faixa
            label="Comprimento da fita"
            value={s.length}
            shown={`${n(s.length)} m`}
            spoken={`${n(s.length)} metros`}
            min={1}
            max={15}
            step={0.5}
            onChange={(v) => set('length', v)}
          />
          <Faixa
            label="Cabo da fonte até a fita"
            value={s.cableLength}
            shown={`${n(s.cableLength)} m`}
            spoken={`${n(s.cableLength)} metros`}
            min={0.5}
            max={15}
            step={0.5}
            onChange={(v) => set('cableLength', v)}
          />
          <div className="lw__field">
            <label htmlFor={`${id}-sec`}>Bitola de cada fio do cabo</label>
            <select
              id={`${id}-sec`}
              value={s.cableSection}
              onChange={(e) => set('cableSection', Number(e.target.value))}
            >
              {SECTIONS.map((mm) => (
                <option key={mm} value={mm}>
                  {n(mm, 2)} mm²
                </option>
              ))}
            </select>
          </div>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={s.bothEnds}
              onChange={(e) => set('bothEnds', e.target.checked)}
            />
            Alimentar pelas duas pontas
          </label>
          <Faixa
            label="Dimmer (ciclo de trabalho do PWM)"
            value={s.duty}
            shown={pct(s.duty)}
            spoken={`${Math.round(s.duty * 100)} por cento`}
            min={0}
            max={1}
            step={0.05}
            onChange={(v) => set('duty', v)}
          />
        </div>
        <div className="lw__output" aria-live="polite">
          <div className="m17-valores">
            <div>
              <span className="lw__value-label">Potência da fita</span>
              <span className="lw__value">{n(r.power)} W</span>
            </div>
            <div>
              <span className="lw__value-label">Fonte (com 20 % de folga)</span>
              <span className="lw__value">
                {r.supply ? `${r.supply} W` : 'Dividir em mais fontes'}
              </span>
            </div>
            <div>
              <span className="lw__value-label">Corrente no cabo</span>
              <span className="lw__value">{n(r.current, 2)} A</span>
            </div>
            <div>
              <span className="lw__value-label">Perda no cabo</span>
              <span className="lw__value">{n(r.cableDrop, 2)} V</span>
            </div>
            <div>
              <span className="lw__value-label">Tensão no começo / no fim</span>
              <span className="lw__value">
                {n(r.startVoltage, 1)} / {n(r.endVoltage, 1)} V
              </span>
            </div>
            <div>
              <span className="lw__value-label">Brilho no começo / no fim</span>
              <span className="lw__value">
                {pct(r.startBrightness)} / {pct(r.endBrightness)}
              </span>
            </div>
          </div>
          <p className="lw__note">
            Com o dimmer em {pct(s.duty)}, a fita consome em média {n(r.dimmedPower)} W. A fonte
            continua sendo a mesma: nos pulsos, a corrente é a de 100 %.
          </p>
          {warn && (
            <p className="lw__status lw__status--warn">
              <span className="lw__status-dot" aria-hidden="true" />O fim da fita fica visivelmente
              mais fraco. Engrosse o cabo, alimente pelas duas pontas ou use fita de 24 V.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
