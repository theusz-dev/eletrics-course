/*
 * Lesson 36.2: the high point of the track. Send a block of power down a
 * three-phase line and choose its voltage, length and cable: see the
 * current, the heat lost on the way and what reaches the city.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { CONDUCTORS, findConductor, HIGH_LOSS, line, LINE_VOLTAGES } from './linha';
import '../m00/widget.css';
import './m36.css';

const STATUS = {
  boa: {
    cls: 'lw__status--ok',
    text: 'Linha bem escolhida: perde pouco e o cabo trabalha folgado.',
  },
  alta: {
    cls: 'lw__status--warn',
    text: `Perda acima de ${formatNumber(HIGH_LOSS * 100, 0)} %: funciona, mas joga fora energia demais. Suba a tensão ou use mais cabo.`,
  },
  sobrecarga: {
    cls: 'lw__status--danger',
    text: 'Corrente acima do que o cabo aguenta: ele esquentaria, esticaria e baixaria até encostar em algo. Suba a tensão, use um cabo maior ou mais circuitos.',
  },
  impossivel: {
    cls: 'lw__status--danger',
    text: 'Impossível: a perda nos fios passaria da própria potência. Nesta tensão, essa energia nunca chegaria do outro lado.',
  },
} as const;

/** Typical evening demand of a house (W), to put the loss in houses. */
const HOUSE = 1500;
const W = 640;
const H = 150;

const mw = (w: number) => `${formatNumber(w / 1e6, w < 10e6 ? 2 : 1)} MW`;

export default function PerdasNaLinha() {
  const titleId = useId();
  const [power, setPower] = useState(300);
  const [kv, setKv] = useState<number>(138);
  const [km, setKm] = useState(200);
  const [cable, setCable] = useState('caa-322');
  const [circuits, setCircuits] = useState(1);
  const r = line({
    power: power * 1e6,
    voltage: kv * 1e3,
    length: km * 1e3,
    conductor: findConductor(cable),
    circuits,
  });
  const s = STATUS[r.status];
  const share = Math.min(r.lossShare, 1);
  const delivered = power * 1e6 * (1 - share);
  // Line colour from cool to hot with the cable loading.
  const heat = Math.min(r.loading, 1.5) / 1.5;
  const lineColor = `hsl(${140 - 140 * heat} 70% ${45 + 10 * heat}%)`;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Simulador de perdas</p>
        <h3 className="lw__title" id={titleId}>
          Leve a energia da usina até a cidade
        </h3>
        <p className="lw__lead">
          Uma linha trifásica leva a potência da usina. Escolha a tensão, a distância e o cabo, e
          veja quanto se perde em calor no caminho.
        </p>
      </div>
      <div className="lw__body">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="m36__tela"
          role="img"
          aria-label={`Linha de ${formatNumber(km, 0)} km em ${formatNumber(kv, 1)} kV: a usina manda ${formatNumber(power, 0)} MW e chegam ${mw(delivered)} à cidade.`}
        >
          <rect x={0} y={H - 22} width={W} height={22} className="m36__solo" />
          {/* Plant */}
          <rect x={20} y={58} width={70} height={70} rx={4} fill="#4a5560" />
          <rect x={30} y={40} width={16} height={30} fill="#5d6a75" />
          <text x={55} y={100} textAnchor="middle" className="m36__forte">
            Usina
          </text>
          {/* Towers and the line */}
          {[0, 1, 2, 3].map((k) => {
            const tx = 150 + k * 110;
            return (
              <path
                key={k}
                d={`M${tx - 12},${H - 22} L${tx},${40} L${tx + 12},${H - 22} M${tx - 16},50 L${tx + 16},50`}
                className="m36__torre"
              />
            );
          })}
          <path
            d={`M90,60 Q120,72 150,50 Q205,66 260,50 Q315,66 370,50 Q425,66 480,50 Q515,66 550,62`}
            fill="none"
            stroke={lineColor}
            strokeWidth={2 + 4 * heat}
          />
          {/* City */}
          {[0, 1, 2, 3].map((k) => (
            <rect
              key={k}
              x={548 + k * 20}
              y={H - 22 - (30 + ((k * 17) % 40))}
              width={16}
              height={30 + ((k * 17) % 40)}
              fill={share >= 1 ? '#2f353a' : '#e8c66a'}
              opacity={share >= 1 ? 1 : 0.35 + 0.65 * (1 - share)}
            />
          ))}
          <text x={600} y={30} textAnchor="middle" className="m36__forte">
            Cidade
          </text>
          <text x={W / 2} y={22} textAnchor="middle">
            {r.status === 'impossivel'
              ? 'A perda passaria da potência enviada'
              : `Perda em calor: ${mw(r.loss)} (${formatNumber(r.lossShare * 100, 2)} %)`}
          </text>
        </svg>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Potência enviada</span>
            <input
              type="range"
              min={10}
              max={3000}
              step={10}
              value={power}
              onChange={(e) => setPower(Number(e.target.value))}
            />
            <output>{formatNumber(power, 0)} MW</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Distância</span>
            <input
              type="range"
              min={10}
              max={1000}
              step={10}
              value={km}
              onChange={(e) => setKm(Number(e.target.value))}
            />
            <output>{formatNumber(km, 0)} km</output>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Tensão da linha</span>
            <select value={kv} onChange={(e) => setKv(Number(e.target.value))}>
              {LINE_VOLTAGES.map((v) => (
                <option key={v} value={v}>
                  {formatNumber(v, 1)} kV
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Cabo de cada fase</span>
            <select value={cable} onChange={(e) => setCable(e.target.value)}>
              {CONDUCTORS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Circuitos em paralelo</span>
            <select value={circuits} onChange={(e) => setCircuits(Number(e.target.value))}>
              {[1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'circuito' : 'circuitos'} ({3 * n} cabos de fase)
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="m36__numeros">
          <p className="m36__numero">
            <span>Corrente em cada fase</span>
            <strong data-corrente>{formatNumber(Math.round(r.current), 0)} A</strong>
          </p>
          <p className="m36__numero">
            <span>Perda em calor</span>
            <strong data-perda>
              {r.status === 'impossivel' ? '—' : `${formatNumber(r.lossShare * 100, 2)} %`}
            </strong>
          </p>
          <p className="m36__numero">
            <span>Chega à cidade</span>
            <strong>{mw(delivered)}</strong>
          </p>
          <p className="m36__numero">
            <span>Queda de tensão</span>
            <strong>
              {r.status === 'impossivel' ? '—' : `${formatNumber(r.dropShare * 100, 1)} %`}
            </strong>
          </p>
          <p className="m36__numero">
            <span>Uso do cabo</span>
            <strong>{formatNumber(r.loading * 100, 0)} %</strong>
          </p>
          <p className="m36__numero">
            <span>A perda abasteceria</span>
            <strong>
              {r.status === 'impossivel'
                ? '—'
                : `${formatNumber(Math.round(r.loss / HOUSE), 0)} casas`}
            </strong>
          </p>
        </div>
        <div role="status" data-situacao={r.status}>
          <p className={`lw__status ${s.cls}`}>{s.text}</p>
        </div>
        <p className="lw__note">
          Fator de potência 1 e resistência típica do cabo quente. A queda e a perda saem da
          corrente na tensão nominal, sem resolver o fluxo de potência completo.
        </p>
      </div>
    </section>
  );
}
