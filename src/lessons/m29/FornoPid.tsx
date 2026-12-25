/*
 * Lesson 29.6: the drying oven under on-off, P, PI and PID control. The whole
 * 15 minutes are simulated at once and drawn; the door opens at 10 min.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  DEFAULT_TUNING,
  DOOR_AT,
  DOOR_FOR,
  DURATION,
  SETPOINT,
  simulate,
  type Mode,
  type Tuning,
} from './pid';
import { Choices, Head, Readout, Slider } from './ui';
import '../m00/widget.css';
import './m29.css';

const W = 480;
const H = 220;
const TOP = 200;

export default function FornoPid() {
  const titleId = useId();
  const [tuning, setTuning] = useState<Tuning>(DEFAULT_TUNING);
  const r = useMemo(() => simulate(tuning), [tuning]);
  const set = (patch: Partial<Tuning>) => setTuning((t) => ({ ...t, ...patch }));
  const x = (t: number) => 34 + (t / DURATION) * (W - 44);
  const y = (v: number) => H - 24 - (Math.min(Math.max(v, 0), TOP) / TOP) * (H - 36);
  const yMv = (p: number) => H - 24 - (p / 100) * 40;
  const every = 4;
  const pv = r.samples
    .filter((_, i) => i % every === 0)
    .map((s) => `${x(s.t)},${y(s.pv)}`)
    .join(' ');
  const mv = r.samples
    .filter((_, i) => i % every === 0)
    .map((s) => `${x(s.t)},${yMv(s.mv)}`)
    .join(' ');
  const pid = tuning.mode !== 'liga-desliga';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <Head
        id={titleId}
        kicker="Malha de controle"
        title="A estufa a 150 °C"
        lead="O CLP lê a temperatura, compara com 150 °C e decide a potência da resistência. Aos 10 minutos alguém abre a porta por 1 minuto. Ajuste o controle e veja a curva."
      />
      <div className="lw__body">
        <Choices
          legend="Controle"
          value={tuning.mode}
          options={(['liga-desliga', 'P', 'PI', 'PID'] as Mode[]).map((m) => ({
            value: m,
            label: m === 'liga-desliga' ? 'Liga-desliga' : m,
          }))}
          onChange={(m) => set({ mode: m })}
        />
        <div className="lw__controls lw__controls--cols">
          {pid ? (
            <>
              <Slider
                label="Ganho Kp"
                value={tuning.kp}
                min={0.5}
                max={20}
                step={0.5}
                unit="% por °C"
                decimals={1}
                onChange={(v) => set({ kp: v })}
              />
              {tuning.mode !== 'P' && (
                <Slider
                  label="Tempo integral Ti"
                  value={tuning.ti}
                  min={10}
                  max={300}
                  step={5}
                  unit="s"
                  onChange={(v) => set({ ti: v })}
                />
              )}
              {tuning.mode === 'PID' && (
                <Slider
                  label="Tempo derivativo Td"
                  value={tuning.td}
                  min={0}
                  max={30}
                  step={1}
                  unit="s"
                  onChange={(v) => set({ td: v })}
                />
              )}
            </>
          ) : (
            <Slider
              label="Histerese"
              value={tuning.hysteresis}
              min={0.5}
              max={10}
              step={0.5}
              unit="°C para cada lado"
              decimals={1}
              onChange={(v) => set({ hysteresis: v })}
            />
          )}
        </div>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="m29__grafico"
          role="img"
          aria-label={`Temperatura ao longo de 15 minutos. Antes de abrir a porta: erro de ${formatNumber(r.offset, 1)} °C e variação de ${formatNumber(r.ripple, 1)} °C.`}
        >
          {[0, 50, 100, 150, 200].map((v) => (
            <g key={v}>
              <line x1={34} x2={W - 10} y1={y(v)} y2={y(v)} className="m29__grade" />
              <text x={30} y={y(v) + 4} textAnchor="end">
                {v}
              </text>
            </g>
          ))}
          <rect
            x={x(DOOR_AT)}
            y={10}
            width={x(DOOR_AT + DOOR_FOR) - x(DOOR_AT)}
            height={H - 34}
            className="m29__porta"
          />
          <text x={x(DOOR_AT) + 3} y={22}>
            porta aberta
          </text>
          <line x1={34} x2={W - 10} y1={y(SETPOINT)} y2={y(SETPOINT)} className="m29__sp" />
          <polyline points={mv} className="m29__curva m29__curva--mv" />
          <polyline points={pv} className="m29__curva" />
          <text x={4} y={12}>
            °C
          </text>
          {[0, 5, 10, 15].map((m) => (
            <text key={m} x={x(m * 60)} y={H - 8} textAnchor="middle">
              {m} min
            </text>
          ))}
        </svg>
        <p className="lw__note">
          <span className="m29__leg m29__leg--pv" /> temperatura{' '}
          <span className="m29__leg m29__leg--sp" /> 150 °C desejados{' '}
          <span className="m29__leg m29__leg--mv" /> potência da resistência (0 a 100 %)
        </p>
        <div className="m29__readouts">
          <Readout label="Passou de 150 °C" data="sobressinal">
            {formatNumber(r.overshoot, 1)} °C
          </Readout>
          <Readout label="Erro antes da porta" data="erro">
            {formatNumber(r.offset, 1)} °C
          </Readout>
          <Readout label="Oscilação" data="oscilacao">
            {formatNumber(r.ripple, 1)} °C
          </Readout>
          <Readout label="Estabiliza (±2 °C) em">
            {r.settling === undefined
              ? 'não estabiliza'
              : `${formatNumber(r.settling / 60, 1)} min`}
          </Readout>
        </div>
      </div>
    </section>
  );
}
