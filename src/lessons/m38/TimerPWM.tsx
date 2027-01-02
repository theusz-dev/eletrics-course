/*
 * Lesson 38.7: a 16-bit timer making PWM and measuring a signal by input
 * capture. Prescaler, auto-reload and compare are typed as the register
 * values the firmware writes.
 */
import { useId, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import { bestFor, capture, pwmPath, timerOutput } from './timer';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m38.css';

const CLOCKS = [84e6, 42e6, 16e6] as const;

function NumberField({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  const id = useId();
  return (
    <label className="lw__field" htmlFor={id}>
      <span className="lw__legend">{label}</span>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        className="emb__mono"
        min={min}
        max={max}
        value={value}
        onChange={(e) => {
          const n = Math.round(Number(e.target.value));
          if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
        }}
      />
    </label>
  );
}

export default function TimerPWM() {
  const titleId = useId();
  const clkId = useId();
  const dutyId = useId();
  const targetId = useId();
  const sigId = useId();
  const [fclk, setFclk] = useState<number>(84e6);
  const [psc, setPsc] = useState(0);
  const [arr, setArr] = useState(3359);
  const [ccr, setCcr] = useState(840);
  const [target, setTarget] = useState(1000);
  const [signal, setSignal] = useState(100);
  const r = timerOutput({ fclk, psc, arr, ccr });
  const best = bestFor(fclk, target);
  const cap = capture(r.tick, signal, arr);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Timer</p>
        <h3 className="lw__title" id={titleId}>
          Prescaler, auto-reload e comparação
        </h3>
        <p className="lw__lead">
          O timer conta de 0 até ARR e recomeça. O prescaler divide o clock antes. A saída fica em 1
          enquanto a contagem está abaixo de CCR. Mude os valores e veja a forma de onda.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={clkId}>
            <span className="lw__legend">Clock do timer</span>
            <select id={clkId} value={fclk} onChange={(e) => setFclk(Number(e.target.value))}>
              {CLOCKS.map((c) => (
                <option key={c} value={c}>
                  {formatNumber(c / 1e6, 0)} MHz
                </option>
              ))}
            </select>
          </label>
          <NumberField label="PSC (prescaler)" value={psc} min={0} max={65535} onChange={setPsc} />
          <NumberField
            label="ARR (auto-reload)"
            value={arr}
            min={1}
            max={65535}
            onChange={(n) => {
              setArr(n);
              setCcr((c) => Math.min(c, n + 1));
            }}
          />
        </div>
        <label className="lw__range" htmlFor={dutyId}>
          <span className="lw__range-head">
            <span>CCR (comparação)</span>
            <output className="emb__mono">{ccr}</output>
          </span>
          <input
            id={dutyId}
            type="range"
            min={0}
            max={arr + 1}
            value={ccr}
            onChange={(e) => setCcr(Number(e.target.value))}
          />
        </label>
        <svg
          className="m38__svg"
          viewBox="0 0 640 90"
          role="img"
          aria-label={`Onda PWM com ${formatNumber(r.duty * 100, 1)} % do tempo em nível alto`}
        >
          <line className="m38__grid-line" x1={0} x2={640} y1={86} y2={86} />
          <path className="m38__wave" d={pwmPath(r.duty, 4, 640, 90)} />
        </svg>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Um tique a cada</span>
            <strong>{formatSI(1 / r.tick, 's')}</strong>
          </p>
          <p className="emb__tile">
            <span>Frequência</span>
            <strong data-freq={r.freq.toFixed(3)}>{formatSI(r.freq, 'Hz')}</strong>
          </p>
          <p className="emb__tile">
            <span>Período</span>
            <strong>{formatSI(r.period, 's')}</strong>
          </p>
          <p className="emb__tile">
            <span>Duty</span>
            <strong data-duty={r.duty.toFixed(4)}>{formatNumber(r.duty * 100, 1)} %</strong>
          </p>
          <p className="emb__tile">
            <span>Resolução</span>
            <strong>
              {formatNumber(r.steps, 0)} passos ({formatNumber(r.bits, 1)} bits)
            </strong>
          </p>
        </div>
        <p className="lw__formula">
          f = {formatNumber(fclk / 1e6, 0)} MHz ÷ ({psc} + 1) ÷ ({arr} + 1) ={' '}
          {formatSI(r.freq, 'Hz')}
        </p>
        {r.problems.length > 0 && (
          <p className="lw__status lw__status--warn" aria-live="polite">
            <span className="lw__status-dot" aria-hidden="true" />
            {r.problems.join(' ')}
          </p>
        )}
        <div className="lw__group">
          <p className="lw__legend">Achar PSC e ARR para uma frequência</p>
          <div className="m38__row">
            <label className="lw__field" htmlFor={targetId}>
              <span className="lw__sr">Frequência desejada, em hertz</span>
              <input
                id={targetId}
                type="number"
                className="emb__mono m38__input"
                min={1}
                max={fclk / 2}
                value={target}
                onChange={(e) => setTarget(Math.max(1, Number(e.target.value) || 1))}
              />
            </label>
            <span>Hz →</span>
            <span className="emb__mono" data-sugestao={`${best.psc}/${best.arr}`}>
              PSC = {best.psc}, ARR = {best.arr}
            </span>
            <button
              type="button"
              className="lw__btn"
              onClick={() => {
                setPsc(best.psc);
                setArr(best.arr);
                setCcr(Math.round((best.arr + 1) / 2));
              }}
            >
              Usar estes valores
            </button>
          </div>
          <p className="lw__note">
            O menor prescaler em que o período cabe em 16 bits dá a maior resolução de duty. Fica em{' '}
            {formatSI(best.actual, 'Hz')}, erro de {formatNumber(best.errorPct, 3)} %.
          </p>
        </div>
        <div className="lw__group">
          <p className="lw__legend">Captura de entrada: medir um sinal com o mesmo timer</p>
          <label className="lw__field" htmlFor={sigId}>
            <span className="lw__legend">Frequência do sinal no pino, em hertz</span>
            <input
              id={sigId}
              type="number"
              className="emb__mono m38__input"
              min={1}
              value={signal}
              onChange={(e) => setSignal(Math.max(1, Number(e.target.value) || 1))}
            />
          </label>
          <p
            className={`lw__status ${cap.overflow ? 'lw__status--danger' : 'lw__status--ok'}`}
            aria-live="polite"
            data-captura={cap.overflow ? 'estouro' : cap.ticks}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            {cap.overflow
              ? `Entre duas bordas passam mais tiques do que o ARR permite contar (${formatNumber(arr + 1, 0)}). O contador dá a volta e a medida sai errada. Aumente o PSC ou conte os estouros.`
              : `Entre duas bordas, o timer conta ${formatNumber(cap.ticks, 0)} tiques: o firmware calcula ${formatNumber(cap.measured, 2)} Hz. Um tique a mais ou a menos muda a medida em ${formatNumber(cap.resolutionPct, 3)} %.`}
          </p>
        </div>
      </div>
    </section>
  );
}
