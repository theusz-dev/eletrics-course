/*
 * Lesson 24.6: the student adjusts a reflow profile and reads what would go
 * wrong with the joints.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { ALLOYS, curve, diagnose, PROBLEMS, type Alloy, type Profile } from './refluxo';
import '../m00/widget.css';
import './m24.css';

const SLIDERS = [
  { key: 'ramp', label: 'Rampa de aquecimento', min: 0.5, max: 6, step: 0.5, unit: '°C/s' },
  { key: 'soak', label: 'Tempo de patamar', min: 20, max: 150, step: 10, unit: 's' },
  { key: 'peak', label: 'Temperatura de pico', min: 170, max: 280, step: 5, unit: '°C' },
  { key: 'above', label: 'Tempo acima da fusão', min: 10, max: 150, step: 5, unit: 's' },
] as const;

const W = 480;
const H = 260;

export default function PerfilRefluxo() {
  const titleId = useId();
  const [p, setP] = useState<Profile>({
    alloy: 'semChumbo',
    ramp: 4.5,
    soak: 40,
    peak: 225,
    above: 20,
  });
  const points = curve(p);
  const problems = diagnose(p);
  const end = Math.max(360, points.at(-1)![0]);
  const x = (t: number) => 40 + (t / end) * (W - 50);
  const y = (c: number) => H - 26 - (c / 300) * (H - 50);
  const { liquidus } = ALLOYS[p.alloy];
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Perfil de refluxo</p>
        <h3 className="lw__title" id={titleId}>
          Ajuste o forno até a junta sair boa
        </h3>
        <p className="lw__lead">
          Mexa nos quatro controles e leia, abaixo do gráfico, o que daria errado com as juntas.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__group">
          <span className="lw__legend">Liga da pasta</span>
          <select value={p.alloy} onChange={(e) => setP({ ...p, alloy: e.target.value as Alloy })}>
            {Object.entries(ALLOYS).map(([id, a]) => (
              <option key={id} value={id}>
                {a.label}, funde a {a.liquidus} °C
              </option>
            ))}
          </select>
        </label>
        <div className="lw__controls lw__controls--cols">
          {SLIDERS.map((s) => (
            <label key={s.key} className="lw__group">
              <span className="lw__legend">{s.label}</span>
              <input
                type="range"
                min={s.min}
                max={s.max}
                step={s.step}
                value={p[s.key]}
                onChange={(e) => setP({ ...p, [s.key]: Number(e.target.value) })}
              />
              <output>
                {formatNumber(p[s.key])} {s.unit}
              </output>
            </label>
          ))}
        </div>
        <svg
          className="refluxo__grafico"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Gráfico de temperatura pelo tempo, com pico de ${p.peak} °C`}
        >
          {[0, 100, 200, 300].map((c) => (
            <g key={c}>
              <line x1={40} x2={W - 10} y1={y(c)} y2={y(c)} className="refluxo__grade" />
              <text x={34} y={y(c) + 4} textAnchor="end">
                {c}
              </text>
            </g>
          ))}
          <line x1={40} x2={W - 10} y1={y(liquidus)} y2={y(liquidus)} className="refluxo__fusao" />
          <text x={W - 12} y={y(liquidus) - 4} textAnchor="end">
            fusão {liquidus} °C
          </text>
          <polyline
            points={points.map(([t, c]) => `${x(t)},${y(c)}`).join(' ')}
            className="refluxo__curva"
          />
          <text x={W - 10} y={H - 6} textAnchor="end">
            tempo (até {formatNumber(Math.round(end))} s)
          </text>
          <text x={4} y={10}>
            °C
          </text>
        </svg>
        <div role="status">
          {problems.length === 0 ? (
            <p>
              <strong>Perfil dentro dos limites típicos.</strong> As juntas devem sair lisas e
              côncavas. Confira sempre a folha de dados da pasta e das peças.
            </p>
          ) : (
            <ul className="editor-trilhas__problemas">
              {problems.map((id) => (
                <li key={id}>{PROBLEMS[id]}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
