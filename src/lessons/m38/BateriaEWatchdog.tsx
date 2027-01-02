/*
 * Lesson 38.9: a sensor node on two AA cells, and the watchdog that saves it
 * when the firmware hangs.
 */
import { useId, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import {
  IWDG_PRESCALERS,
  MODES,
  REGULATORS,
  averageCurrent,
  autonomyHours,
  formatDuration,
  watchdogRun,
  type KickWhere,
  type PowerMode,
} from './energia';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m38.css';

const INTERVALS = [1, 10, 60, 600] as const;
const ACTIVE = [0.01, 0.05, 0.2] as const;
const LOOPS = [0.005, 0.05, 0.5] as const;

function Bateria() {
  const ids = [useId(), useId(), useId()];
  const [mode, setMode] = useState<PowerMode>('run');
  const [interval, setEvery] = useState<number>(60);
  const [active, setActive] = useState<number>(0.05);
  const [reg, setReg] = useState<(typeof REGULATORS)[number]['id']>('comum');
  const [led, setLed] = useState(true);
  const node = {
    mode,
    interval,
    active,
    regulator: REGULATORS.find((r) => r.id === reg)!.current,
    powerLed: led,
    batteryMah: 2000,
  };
  const a = averageCurrent(node);
  const hours = autonomyHours(node);
  return (
    <div className="lw__group" data-bateria>
      <p className="lw__legend">O nó de sensor: acorda, mede, envia e dorme</p>
      <div className="emb__tabs" role="group" aria-label="Modo entre as medidas">
        {(Object.keys(MODES) as PowerMode[]).map((m) => (
          <button
            key={m}
            type="button"
            className="lw__btn"
            aria-pressed={mode === m}
            onClick={() => setMode(m)}
          >
            {MODES[m].label}
          </button>
        ))}
      </div>
      <p className="lw__note">{MODES[mode].what}</p>
      <div className="lw__controls lw__controls--cols">
        <label className="lw__field" htmlFor={ids[0]}>
          <span className="lw__legend">Uma medida a cada</span>
          <select id={ids[0]} value={interval} onChange={(e) => setEvery(Number(e.target.value))}>
            {INTERVALS.map((i) => (
              <option key={i} value={i}>
                {i < 60 ? `${i} s` : `${i / 60} min`}
              </option>
            ))}
          </select>
        </label>
        <label className="lw__field" htmlFor={ids[1]}>
          <span className="lw__legend">Tempo acordado por medida</span>
          <select id={ids[1]} value={active} onChange={(e) => setActive(Number(e.target.value))}>
            {ACTIVE.map((i) => (
              <option key={i} value={i}>
                {formatNumber(i * 1000, 0)} ms
              </option>
            ))}
          </select>
        </label>
        <label className="lw__field" htmlFor={ids[2]}>
          <span className="lw__legend">Regulador da placa</span>
          <select id={ids[2]} value={reg} onChange={(e) => setReg(e.target.value as typeof reg)}>
            {REGULATORS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="lw__check">
        <input type="checkbox" checked={led} onChange={(e) => setLed(e.target.checked)} />
        LED de "ligado" na placa (2 mA)
      </label>
      <div className="emb__tiles">
        <p className="emb__tile">
          <span>Média do microcontrolador</span>
          <strong>{formatSI(a.mcu, 'A')}</strong>
        </p>
        <p className={`emb__tile ${a.board > a.mcu ? 'emb__tile--warn' : ''}`}>
          <span>Resto da placa</span>
          <strong>{formatSI(a.board, 'A')}</strong>
        </p>
        <p className="emb__tile">
          <span>Corrente média</span>
          <strong>{formatSI(a.avg, 'A')}</strong>
        </p>
        <p className="emb__tile emb__tile--ok">
          <span>Duas pilhas AA (2.000 mAh)</span>
          <strong data-autonomia-dias={Math.round(hours / 24)}>{formatDuration(hours)}</strong>
        </p>
      </div>
      {a.board > a.mcu && mode !== 'run' && (
        <p className="lw__status lw__status--warn" aria-live="polite">
          <span className="lw__status-dot" aria-hidden="true" />O microcontrolador já dorme, mas a
          placa gasta mais do que ele. Baixo consumo é projeto da placa inteira, não só do firmware.
        </p>
      )}
    </div>
  );
}

function Watchdog() {
  const ids = [useId(), useId(), useId()];
  const name = useId();
  const [pre, setPre] = useState<number>(32);
  const [reload, setReload] = useState(999);
  const [where, setWhere] = useState<KickWhere>('laco');
  const [loop, setLoop] = useState<number>(0.005);
  const [hung, setHung] = useState(false);
  const w = watchdogRun(pre, reload, where, loop, 10);
  const state = w.falseReset
    ? 'falso'
    : !hung
      ? 'rodando'
      : w.resetAt === null
        ? 'travada'
        : 'reiniciou';
  return (
    <div className="lw__group" data-watchdog>
      <p className="lw__legend">O watchdog independente</p>
      <div className="lw__controls lw__controls--cols">
        <label className="lw__field" htmlFor={ids[0]}>
          <span className="lw__legend">Prescaler</span>
          <select id={ids[0]} value={pre} onChange={(e) => setPre(Number(e.target.value))}>
            {IWDG_PRESCALERS.map((p) => (
              <option key={p} value={p}>
                ÷ {p}
              </option>
            ))}
          </select>
        </label>
        <label className="lw__field" htmlFor={ids[2]}>
          <span className="lw__legend">Uma volta do laço principal</span>
          <select id={ids[2]} value={loop} onChange={(e) => setLoop(Number(e.target.value))}>
            {LOOPS.map((l) => (
              <option key={l} value={l}>
                {formatNumber(l * 1000, 0)} ms
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="lw__range" htmlFor={ids[1]}>
        <span className="lw__range-head">
          <span>Recarga (RLR, 0 a 4.095)</span>
          <output className="emb__mono">{reload}</output>
        </span>
        <input
          id={ids[1]}
          type="range"
          min={0}
          max={4095}
          value={reload}
          onChange={(e) => setReload(Number(e.target.value))}
        />
      </label>
      <fieldset className="lw__group">
        <legend className="lw__legend">Onde o firmware alimenta o watchdog</legend>
        <div className="lw__choices">
          <label className="lw__choice">
            <input
              type="radio"
              name={name}
              checked={where === 'laco'}
              onChange={() => setWhere('laco')}
            />
            No fim de cada volta do laço principal
          </label>
          <label className="lw__choice">
            <input
              type="radio"
              name={name}
              checked={where === 'timer'}
              onChange={() => setWhere('timer')}
            />
            Numa interrupção de timer, a cada 1 ms
          </label>
        </div>
      </fieldset>
      <p className="lw__formula">
        tempo = {pre} × ({reload} + 1) ÷ 32.000 Hz = {formatSI(w.timeout, 's')}
      </p>
      <div className="m38__row">
        <button
          type="button"
          className="lw__btn lw__btn--primary"
          onClick={() => setHung(true)}
          disabled={hung}
        >
          Travar o laço (sensor I2C não responde)
        </button>
        <button type="button" className="lw__btn" onClick={() => setHung(false)} disabled={!hung}>
          Religar
        </button>
      </div>
      <p
        className={`lw__status ${state === 'reiniciou' || state === 'rodando' ? 'lw__status--ok' : 'lw__status--danger'}`}
        aria-live="polite"
        data-estado-watchdog={state}
      >
        <span className="lw__status-dot" aria-hidden="true" />
        {state === 'falso'
          ? `Uma volta do laço leva ${formatNumber(loop * 1000, 0)} ms, mais que o tempo do watchdog. Ele reinicia a placa a cada ${formatSI(w.timeout, 's')}, mesmo com o firmware saudável.`
          : state === 'rodando'
            ? 'Firmware rodando. O watchdog é alimentado a tempo e nada acontece.'
            : state === 'travada'
              ? 'O laço principal travou, mas a interrupção do timer continua alimentando o watchdog. A placa fica travada para sempre: o watchdog não vê nada.'
              : `O laço travou e parou de alimentar o watchdog. ${formatSI(w.timeout, 's')} depois, ele reinicia a placa. No boot, o firmware lê a causa do reset (flag IWDGRSTF) e pode registrar o que houve.`}
      </p>
    </div>
  );
}

export default function BateriaEWatchdog() {
  const titleId = useId();
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Baixo consumo</p>
        <h3 className="lw__title" id={titleId}>
          Meses de bateria e um cão de guarda
        </h3>
        <p className="lw__lead">
          Escolha como o microcontrolador espera entre as medidas e veja quanto duram duas pilhas.
          Depois, trave o firmware e veja se o watchdog salva a placa.
        </p>
      </div>
      <div className="lw__body">
        <Bateria />
        <Watchdog />
      </div>
    </section>
  );
}
