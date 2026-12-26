/*
 * Lesson 36.8: the pole transformer of a street at each hour of the day.
 * Choose how many houses, how long the street is, the transformer and the
 * season; follow its load and the voltage at the last house.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { ADEQUATE, NOMINAL, street, TRANSFORMERS, type Season } from './poste';
import '../m00/widget.css';
import './m36.css';

const W = 640;
const H = 170;
const V_MIN = 105;
const V_MAX = 135;
const py = (v: number) => 16 + ((V_MAX - v) / (V_MAX - V_MIN)) * (H - 46);

const STATUS = {
  adequada: { cls: 'lw__status--ok', text: 'Tensão adequada até a última casa.' },
  baixa: {
    cls: 'lw__status--danger',
    text: `A última casa recebe menos de ${ADEQUATE.min} V: fora da faixa adequada. O chuveiro esquenta menos e motores sofrem. A distribuidora precisa dividir a rede ou pôr outro transformador no meio do caminho.`,
  },
  alta: { cls: 'lw__status--warn', text: `Acima de ${ADEQUATE.max} V: fora da faixa adequada.` },
} as const;

export default function RuaNoFimDaTarde() {
  const titleId = useId();
  const [houses, setHouses] = useState(40);
  const [length, setLength] = useState(300);
  const [kva, setKva] = useState(75);
  const [hour, setHour] = useState(19);
  const [season, setSeason] = useState<Season>('verao');
  const r = street({ houses, length, kva, hour, season });
  const s = STATUS[r.status];
  const mid = W / 2;
  const half = (W - 80) / 2;
  // Voltage along each half of the street: an evenly spread load gives a parabola.
  const profile = (dir: 1 | -1) =>
    Array.from({ length: 21 }, (_, k) => {
      const x = k / 20;
      const v = r.atPole - (r.atPole - r.atLastHouse) * (2 * x - x * x);
      return `${k ? 'L' : 'M'}${mid + dir * x * half},${py(v)}`;
    }).join(' ');

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">O transformador do poste</p>
        <h3 className="lw__title" id={titleId}>
          A tensão na última casa da rua
        </h3>
        <p className="lw__lead">
          O transformador fica no meio da rua e manda a energia para os dois lados por um cabo
          multiplexado de alumínio. As casas se dividem entre as três fases.
        </p>
      </div>
      <div className="lw__body">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="m36__tela"
          role="img"
          aria-label={`Tensão fase-neutro ao longo da rua: ${formatNumber(r.atPole, 1)} V no poste e ${formatNumber(r.atLastHouse, 1)} V nas casas das pontas.`}
        >
          <rect
            x={40}
            y={py(ADEQUATE.max)}
            width={W - 80}
            height={py(ADEQUATE.min) - py(ADEQUATE.max)}
            className="m36__faixa"
          />
          {[110, 117, 127, 133].map((v) => (
            <g key={v}>
              <line x1={40} x2={W - 40} y1={py(v)} y2={py(v)} className="m36__grade" />
              <text x={36} y={py(v) + 4} textAnchor="end">
                {v} V
              </text>
            </g>
          ))}
          <path d={profile(1)} className="m36__curva" />
          <path d={profile(-1)} className="m36__curva" />
          <rect x={mid - 6} y={py(r.atPole) - 18} width={12} height={14} fill="#9aa4ab" />
          <text x={mid} y={H - 8} textAnchor="middle">
            Poste com o transformador
          </text>
          <text x={44} y={H - 8}>
            Última casa
          </text>
          <text x={W - 44} y={H - 8} textAnchor="end">
            Última casa
          </text>
        </svg>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Hora do dia</span>
            <input
              type="range"
              min={0}
              max={23}
              step={1}
              value={hour}
              onChange={(e) => setHour(Number(e.target.value))}
            />
            <output>{hour} h</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Casas ligadas no transformador</span>
            <input
              type="range"
              min={10}
              max={80}
              step={1}
              value={houses}
              onChange={(e) => setHouses(Number(e.target.value))}
            />
            <output>{houses} casas</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Comprimento da rua</span>
            <input
              type="range"
              min={100}
              max={1000}
              step={50}
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
            />
            <output>{formatNumber(length, 0)} m</output>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Transformador</span>
            <select value={kva} onChange={(e) => setKva(Number(e.target.value))}>
              {TRANSFORMERS.map((k) => (
                <option key={k} value={k}>
                  {formatNumber(k, 1)} kVA
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Estação</span>
            <select value={season} onChange={(e) => setSeason(e.target.value as Season)}>
              <option value="verao">Verão</option>
              <option value="inverno">Inverno (chuveiros no banho da noite)</option>
            </select>
          </label>
        </div>
        <div className="m36__numeros">
          <p className="m36__numero">
            <span>Demanda da rua</span>
            <strong>{formatNumber(r.demand, 1)} kW</strong>
          </p>
          <p className="m36__numero">
            <span>Carga do transformador</span>
            <strong data-carga>{formatNumber(r.loading * 100, 0)} %</strong>
          </p>
          <p className="m36__numero">
            <span>Corrente por fase</span>
            <strong>{formatNumber(Math.round(r.current), 0)} A</strong>
          </p>
          <p className="m36__numero">
            <span>No poste</span>
            <strong>{formatNumber(r.atPole, 1)} V</strong>
          </p>
          <p className="m36__numero">
            <span>Na última casa</span>
            <strong data-ultima={r.status}>{formatNumber(r.atLastHouse, 1)} V</strong>
          </p>
        </div>
        <div role="status">
          <p className={`lw__status ${s.cls}`}>{s.text}</p>
          {r.overloaded && (
            <p className="lw__status lw__status--danger">
              Transformador acima de 120 % da potência dele: o óleo esquenta e, se isso se repetir
              toda noite, ele queima ou o elo fusível rompe.
            </p>
          )}
        </div>
        <p className="lw__note">
          Tensão fase-neutro, nominal de {NOMINAL} V, carga equilibrada e demanda diversificada
          típica. Faixa adequada do PRODIST: de {ADEQUATE.min} V a {ADEQUATE.max} V.
        </p>
      </div>
    </section>
  );
}
