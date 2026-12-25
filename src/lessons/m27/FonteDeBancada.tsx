/*
 * Lesson 27.2: six phones on the bench supply. The student sets the voltage
 * and the current limit, connects the supply to the battery connector,
 * presses the power button and reads the ammeter, then says what the
 * current pattern means.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { display } from './visor';
import { PATTERNS, PHONES, supply, UVLO, VMAX, type Pattern } from './ligacao';
import '../m00/widget.css';
import './m27.css';

const WINDOW = 15;
const TICK = 0.05;
const W = 480;
const H = 180;

interface Run {
  t: number;
  press: number | undefined;
  samples: [number, number][];
}

const IDLE: Run = { t: 0, press: undefined, samples: [] };

export default function FonteDeBancada() {
  const titleId = useId();
  const [phone, setPhone] = useState('A');
  const [volts, setVolts] = useState(4);
  const [limit, setLimit] = useState(2);
  const [on, setOn] = useState(false);
  const [run, setRun] = useState<Run>(IDLE);
  const [guess, setGuess] = useState<Pattern | ''>('');
  const [checked, setChecked] = useState(false);
  const settings = useRef({ volts, limit, phone });
  useEffect(() => {
    settings.current = { volts, limit, phone };
  }, [volts, limit, phone]);

  const fault = PHONES.find((p) => p.id === phone)!;

  useEffect(() => {
    if (!on) return;
    const id = window.setInterval(() => {
      setRun((r) => {
        if (r.t >= 60) return r;
        const t = r.t + TICK;
        const s = settings.current;
        const f = PHONES.find((p) => p.id === s.phone)!.fault;
        const read = supply(f, t, r.press, { volts: s.volts, limit: s.limit });
        const samples = [...r.samples, [t, read.amps] as [number, number]].filter(
          ([ts]) => ts > t - WINDOW,
        );
        return { ...r, t, samples };
      });
    }, TICK * 1000);
    return () => window.clearInterval(id);
  }, [on]);

  const reading = on
    ? supply(fault.fault, run.t, run.press, { volts, limit })
    : { volts: 0, amps: 0, limiting: false };

  const toggle = () => {
    setRun(IDLE);
    setOn(!on);
  };
  const choosePhone = (id: string) => {
    setPhone(id);
    setOn(false);
    setRun(IDLE);
    setGuess('');
    setChecked(false);
  };
  const press = () => setRun((r) => ({ ...r, press: r.t }));

  const top = Math.max(0.4, Math.min(3, limit * 1.1));
  const x0 = Math.max(0, run.t - WINDOW);
  const x = (t: number) => 40 + ((t - x0) / WINDOW) * (W - 50);
  const y = (a: number) => H - 22 - (Math.min(a, top) / top) * (H - 36);
  const ticks = [0, top / 2, top];

  const warning =
    volts > VMAX
      ? `Acima de ${formatNumber(VMAX)} V: mais do que uma bateria de celular entrega. Pode queimar o carregador e o PMIC.`
      : volts < UVLO
        ? `Abaixo de ${formatNumber(UVLO)} V o PMIC não liga: é como uma bateria descarregada.`
        : undefined;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Fonte de bancada</p>
        <h3 className="lw__title" id={titleId}>
          Seis celulares que não ligam: o que o amperímetro conta
        </h3>
        <p className="lw__lead">
          A fonte vai no conector da bateria. Ajuste a tensão e o limite, ligue a fonte, espere um
          pouco e só então aperte o botão liga.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Celular na bancada</legend>
          <div className="lw__choices">
            {PHONES.map((p) => (
              <label key={p.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-celular`}
                  checked={phone === p.id}
                  onChange={() => choosePhone(p.id)}
                />
                Celular {p.id}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Tensão ajustada</span>
            <input
              type="range"
              min={3}
              max={5}
              step={0.1}
              value={volts}
              onChange={(e) => setVolts(Number(e.target.value))}
            />
            <output>{formatNumber(volts, 1)} V</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Limite de corrente</span>
            <input
              type="range"
              min={0.1}
              max={3}
              step={0.1}
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
            />
            <output>{formatNumber(limit, 1)} A</output>
          </label>
        </div>
        {warning && <p className="lw__status lw__status--warn">{warning}</p>}
        <div className="m27__fonte">
          <div className="m27__visores">
            <div className="m27__visor">
              <small>tensão</small>
              <b data-tensao>{display(reading.volts, 2)} V</b>
            </div>
            <div className="m27__visor m27__visor--a">
              <small>corrente</small>
              <b data-corrente>{display(reading.amps, 3)} A</b>
            </div>
            {reading.limiting && (
              <span className="m27__cc" data-cc title="Em limite de corrente">
                CC
              </span>
            )}
          </div>
          <svg
            className="m27__grafico"
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`Corrente da fonte nos últimos ${WINDOW} segundos. Agora: ${formatNumber(reading.amps, 3)} A.`}
          >
            {ticks.map((a) => (
              <g key={a}>
                <line x1={40} x2={W - 10} y1={y(a)} y2={y(a)} className="m27__grade" />
                <text x={34} y={y(a) + 4} textAnchor="end">
                  {formatNumber(a, 2)}
                </text>
              </g>
            ))}
            {limit <= top && (
              <line x1={40} x2={W - 10} y1={y(limit)} y2={y(limit)} className="m27__limite" />
            )}
            {run.press !== undefined && run.press > x0 && (
              <g>
                <line
                  x1={x(run.press)}
                  x2={x(run.press)}
                  y1={14}
                  y2={H - 22}
                  className="m27__grade"
                />
                <text x={x(run.press) + 4} y={24}>
                  botão
                </text>
              </g>
            )}
            {run.samples.length > 1 && (
              <polyline
                className="m27__curva"
                points={run.samples.map(([t, a]) => `${x(t)},${y(a)}`).join(' ')}
              />
            )}
            <text x={4} y={12}>
              A
            </text>
            <text x={W - 10} y={H - 6} textAnchor="end">
              últimos {WINDOW} s
            </text>
          </svg>
          <div className="lw__controls">
            <button type="button" className="lw__btn lw__btn--primary" onClick={toggle}>
              {on ? 'Desligar a fonte' : 'Ligar a fonte'}
            </button>
            <button type="button" className="lw__btn" onClick={press} disabled={!on}>
              Apertar o botão liga
            </button>
          </div>
        </div>
        <label className="lw__field">
          <span className="lw__legend">O que a corrente do celular {phone} mostra?</span>
          <select
            value={guess}
            onChange={(e) => {
              setGuess(e.target.value as Pattern | '');
              setChecked(false);
            }}
          >
            <option value="">Escolha</option>
            {PATTERNS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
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
            (guess === fault.pattern ? (
              <p className="lw__status lw__status--ok">
                <strong>Isso.</strong> {fault.explanation}
              </p>
            ) : (
              <p className="lw__status lw__status--danger">
                Ainda não. Desligue a fonte, ligue de novo, espere alguns segundos antes de apertar
                o botão e observe a corrente antes e depois dele.
              </p>
            ))}
        </div>
      </div>
    </section>
  );
}
