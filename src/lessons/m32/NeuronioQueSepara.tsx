/*
 * Lesson 32.2: one neuron, two inputs and a bias. Move the weights and the
 * bias until the line separates the falls from the other movements.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { AXES, KIND_LABEL, START, movements, saysFall, score, type Neuron } from './neuronio';
import '../m00/widget.css';
import './m32.css';

const W = 480;
const H = 300;
const L = 44;
const B = 34;
const sx = (p: number) => L + (p / AXES.pico[1]) * (W - L - 12);
const sy = (s: number) => H - B - (s / AXES.parado[1]) * (H - B - 12);

const SHAPE: Record<string, string> = { queda: '●', correr: '▲', sentar: '■', andar: '◆' };

export default function NeuronioQueSepara() {
  const titleId = useId();
  const data = useMemo(() => movements(), []);
  const [n, setN] = useState<Neuron>(START);
  const s = score(n, data);

  // The line w1·p + w2·s + b = 0, clipped to the plot.
  const pts: [number, number][] = [];
  const [p0, p1] = AXES.pico;
  const [s0, s1] = AXES.parado;
  if (Math.abs(n.w2) > 1e-9) {
    for (const p of [p0, p1]) pts.push([p, -(n.w1 * p + n.b) / n.w2]);
  } else if (Math.abs(n.w1) > 1e-9) {
    for (const st of [s0, s1]) pts.push([-n.b / n.w1, st]);
  }
  const clip = pts.map(([p, st]) => [sx(p), sy(Math.min(Math.max(st, -50), 60))] as const);

  const slider = (key: keyof Neuron, label: string, min: number, max: number) => (
    <label className="lw__group">
      <span className="lw__legend">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={0.05}
        value={n[key]}
        onChange={(e) => setN({ ...n, [key]: Number(e.target.value) })}
      />
      <output>{formatNumber(n[key], 2)}</output>
    </label>
  );

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Um neurônio</p>
        <h3 className="lw__title" id={titleId}>
          Separe as quedas dos outros movimentos
        </h3>
        <p className="lw__lead">
          Cada ponto é um movimento medido por uma pulseira: o pico da aceleração e o tempo parado
          depois. O neurônio diz &quot;queda&quot; do lado verde da linha.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          {slider('w1', 'Peso do pico (w₁)', -2, 2)}
          {slider('w2', 'Peso do tempo parado (w₂)', -1, 1)}
          {slider('b', 'Viés (b)', -8, 4)}
        </div>
        <p className="lw__formula">
          z = {formatNumber(n.w1, 2)} × pico + {formatNumber(n.w2, 2)} × parado +{' '}
          {formatNumber(n.b, 2)}; queda se z &gt; 0
        </p>
        <svg
          className="m32__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Gráfico com ${data.length} movimentos. O neurônio acerta ${s.correct} de ${s.total}.`}
        >
          {[0, 1, 2, 3, 4].map((p) => (
            <g key={`p${p}`}>
              <line x1={sx(p)} x2={sx(p)} y1={12} y2={H - B} className="m32__grade" />
              <text x={sx(p)} y={H - B + 14} textAnchor="middle">
                {p} g
              </text>
            </g>
          ))}
          {[0, 2, 4, 6, 8, 10].map((st) => (
            <g key={`s${st}`}>
              <line x1={L} x2={W - 12} y1={sy(st)} y2={sy(st)} className="m32__grade" />
              <text x={L - 6} y={sy(st) + 4} textAnchor="end">
                {st} s
              </text>
            </g>
          ))}
          <text x={W - 12} y={H - 4} textAnchor="end">
            pico da aceleração
          </text>
          <text x={4} y={10}>
            tempo parado depois
          </text>
          {clip.length === 2 && (
            <line
              x1={clip[0]![0]}
              y1={clip[0]![1]}
              x2={clip[1]![0]}
              y2={clip[1]![1]}
              className="m32__marca"
              style={{ strokeWidth: 2, strokeDasharray: 'none' }}
            />
          )}
          {data.map((m, i) => (
            <text
              key={i}
              x={sx(m.pico)}
              y={sy(m.parado) + 4}
              textAnchor="middle"
              className={saysFall(n, m) ? 'm32__classe-a' : 'm32__classe-b'}
              style={{ fontSize: 13 }}
            >
              {SHAPE[m.kind]}
            </text>
          ))}
        </svg>
        <p className="lw__note">
          {Object.entries(KIND_LABEL)
            .map(([k, l]) => `${SHAPE[k]} ${l}`)
            .join('   ')}
          . Verde: o neurônio diz queda. Vermelho: diz que não.
        </p>
        <div className="m32__numeros">
          <p className="m32__numero">
            <span>Acertos</span>
            <strong data-acertos>
              {s.correct} de {s.total}
            </strong>
          </p>
          <p className="m32__numero">
            <span>Quedas perdidas</span>
            <strong>{s.missed}</strong>
          </p>
          <p className="m32__numero">
            <span>Alarmes falsos</span>
            <strong>{s.falseAlarms}</strong>
          </p>
        </div>
        <div role="status">
          {s.correct === s.total ? (
            <p className="lw__status lw__status--ok">
              <strong>Separou tudo.</strong> Uma linha reta bastou porque a queda é &quot;pico forte
              E muito tempo parado&quot;.
            </p>
          ) : s.missed > 0 ? (
            <p className="lw__status lw__status--danger">
              <strong>
                {s.missed} {s.missed === 1 ? 'queda perdida' : 'quedas perdidas'}.
              </strong>{' '}
              Num alarme para idosos, este é o pior erro.
            </p>
          ) : (
            <p className="lw__status lw__status--warn">
              <strong>
                {s.falseAlarms} {s.falseAlarms === 1 ? 'alarme falso' : 'alarmes falsos'}.
              </strong>{' '}
              Nenhuma queda perdida, mas a família vai ser chamada à toa.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
