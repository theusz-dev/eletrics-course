/*
 * Lesson 38.6: three interrupts on one core. Set their priorities, make the
 * timer handler slow, and watch who waits, who preempts and which serial
 * byte is lost. Below, the race on a shared counter.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { RACE_MAIN, race, scenario, schedule, type RacePoint } from './nvic';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m38.css';

const LANES = [
  { id: 'main', label: 'main' },
  { id: 'timer', label: 'Timer' },
  { id: 'uart', label: 'Serial' },
  { id: 'botao', label: 'Botão' },
] as const;

const HORIZON = 260;
const W = 640;
const LANE_H = 26;
const LEFT = 56;

const POINTS: readonly [RacePoint, string][] = [
  [0, 'Antes do LDR'],
  [1, 'Entre o LDR e o ADDS'],
  [2, 'Entre o ADDS e o STR'],
  [3, 'Depois do STR'],
];

function Timeline({
  prio,
  long,
}: {
  prio: { timer: number; uart: number; botao: number };
  long: boolean;
}) {
  const irqs = scenario(prio, long);
  const s = schedule(irqs, HORIZON);
  const x = (t: number) => LEFT + ((W - LEFT - 8) * t) / HORIZON;
  const y = (id: string) => 8 + LANES.findIndex((l) => l.id === id) * LANE_H;
  const missed = s.outcomes.filter((o) => o.missed);
  return (
    <>
      <div
        className="emb__scroll"
        tabIndex={0}
        role="region"
        aria-label="Linha do tempo (role para o lado se precisar)"
      >
        <svg
          className="m38__svg m38__svg--wide"
          viewBox={`0 0 ${W} ${LANES.length * LANE_H + 30}`}
          role="img"
          aria-label={`Linha do tempo de 0 a ${HORIZON} microssegundos. ${missed.length ? `${missed.length} byte da serial perdido.` : 'Nenhum byte perdido.'}`}
        >
          {LANES.map((l) => (
            <g key={l.id}>
              <rect
                className="m38__lane"
                x={LEFT}
                y={y(l.id)}
                width={W - LEFT - 8}
                height={LANE_H - 6}
                rx={3}
              />
              <text x={4} y={y(l.id) + 15}>
                {l.label}
              </text>
            </g>
          ))}
          {[0, 50, 100, 150, 200, 250].map((t) => (
            <g key={t}>
              <line
                className="m38__grid-line"
                x1={x(t)}
                x2={x(t)}
                y1={4}
                y2={LANES.length * LANE_H + 6}
              />
              <text x={x(t) - 8} y={LANES.length * LANE_H + 22}>
                {t} µs
              </text>
            </g>
          ))}
          {s.segments.map((g, i) => (
            <rect
              key={i}
              className={`m38__seg-${g.who}`}
              x={x(g.start)}
              y={y(g.who) + 2}
              width={Math.max(1, x(g.end) - x(g.start))}
              height={LANE_H - 10}
              rx={2}
            />
          ))}
          {irqs.flatMap((q) =>
            q.arrivals.map((t) => (
              <path
                key={`${q.id}-${t}`}
                d={`M${x(t)} ${y(q.id) - 2} l-4 -5 h8 z`}
                className={`m38__seg-${q.id}`}
              />
            )),
          )}
          {missed.map((o) => (
            <circle
              key={o.arrival}
              className="m38__miss"
              cx={x(o.arrival + 86.8)}
              cy={y(o.id) + 10}
              r={5}
            />
          ))}
        </svg>
      </div>
      <div
        className="emb__scroll"
        tabIndex={0}
        role="region"
        aria-label="Latência de cada interrupção"
      >
        <table className="emb__table">
          <thead>
            <tr>
              <th>Interrupção</th>
              <th>Chegou</th>
              <th>Começou</th>
              <th>Esperou</th>
            </tr>
          </thead>
          <tbody>
            {s.outcomes
              .slice()
              .sort((a, b) => a.arrival - b.arrival)
              .map((o) => (
                <tr key={`${o.id}-${o.arrival}`} data-perdeu={o.missed ? 'sim' : 'nao'}>
                  <td>{LANES.find((l) => l.id === o.id)!.label}</td>
                  <td className="emb__num">{formatNumber(o.arrival, 0)} µs</td>
                  <td className="emb__num">
                    {Number.isNaN(o.start) ? 'não começou' : `${formatNumber(o.start, 0)} µs`}
                  </td>
                  <td className="emb__num">
                    {Number.isNaN(o.latency) ? '?' : `${formatNumber(o.latency, 0)} µs`}
                    {o.missed ? ' · byte perdido' : ''}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <p
        className={`lw__status ${missed.length ? 'lw__status--danger' : 'lw__status--ok'}`}
        aria-live="polite"
        data-perdidos={missed.length}
      >
        <span className="lw__status-dot" aria-hidden="true" />
        {missed.length
          ? 'A serial esperou mais de 86,8 µs, o tempo de chegar o próximo byte a 115.200 bit/s. O byte novo sobrescreveu o antigo (overrun): um dado se perdeu sem nenhum erro visível no código.'
          : 'Nenhuma interrupção esperou demais. Repare em quem interrompe quem: só um número de prioridade menor interrompe; prioridades iguais esperam a vez.'}
      </p>
    </>
  );
}

function Race() {
  const [at, setAt] = useState<RacePoint>(1);
  const [critical, setCritical] = useState(false);
  const r = race(at, critical);
  const name = useId();
  return (
    <div className="lw__group" data-corrida>
      <p className="lw__legend">A corrida no contador</p>
      <p className="lw__note">
        O main faz <code>contador++</code>, que vira três instruções ({RACE_MAIN.join(', ')}). A
        interrupção também soma 1. O contador começa em 10: depois dos dois incrementos, deveria
        valer 12.
      </p>
      <fieldset className="lw__group">
        <legend className="lw__legend">Quando a interrupção chega</legend>
        <div className="lw__choices">
          {POINTS.map(([p, l]) => (
            <label key={p} className="lw__choice">
              <input type="radio" name={name} checked={at === p} onChange={() => setAt(p)} />
              {l}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="lw__check">
        <input type="checkbox" checked={critical} onChange={(e) => setCritical(e.target.checked)} />
        Proteger com uma seção crítica (__disable_irq e __enable_irq)
      </label>
      <ol className="m38__steps">
        {r.steps.map((s, i) => (
          <li key={i} data-quem={s.who}>
            <span className="emb__mono">{s.text}</span> · contador na RAM = {s.memory}
            {s.r0 !== null && s.who === 'main' ? `, r0 = ${s.r0}` : ''}
          </li>
        ))}
      </ol>
      <p
        className={`lw__status ${r.final === 12 ? 'lw__status--ok' : 'lw__status--danger'}`}
        aria-live="polite"
        data-final={r.final}
      >
        <span className="lw__status-dot" aria-hidden="true" />
        {r.final === 12
          ? `O contador termina em 12.${critical ? ' A interrupção esperou o fim da seção crítica e rodou logo depois.' : ''}`
          : 'O contador termina em 11: o main gravou por cima o valor que a interrupção tinha acabado de escrever. Perdeu uma contagem.'}
      </p>
    </div>
  );
}

export default function LinhaDoTempoNVIC() {
  const titleId = useId();
  const sel = [useId(), useId(), useId()];
  const [prio, setPrio] = useState({ timer: 2, uart: 1, botao: 3 });
  const [long, setLong] = useState(false);
  const keys = ['timer', 'uart', 'botao'] as const;
  const labels = {
    timer: 'Prioridade do timer',
    uart: 'Prioridade da serial',
    botao: 'Prioridade do botão',
  };
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">NVIC</p>
        <h3 className="lw__title" id={titleId}>
          Quem interrompe quem
        </h3>
        <p className="lw__lead">
          Três interrupções disputam o núcleo. Número menor é mais urgente. Troque as prioridades,
          deixe a interrupção do timer lenta e veja a serial perder um byte.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          {keys.map((k, i) => (
            <label key={k} className="lw__field" htmlFor={sel[i]}>
              <span className="lw__legend">{labels[k]}</span>
              <select
                id={sel[i]}
                value={prio[k]}
                onChange={(e) => setPrio((p) => ({ ...p, [k]: Number(e.target.value) }))}
              >
                {[0, 1, 2, 3].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <label className="lw__check">
          <input type="checkbox" checked={long} onChange={(e) => setLong(e.target.checked)} />A
          interrupção do timer chama printf (120 µs em vez de 20 µs)
        </label>
        <Timeline prio={prio} long={long} />
        <Race />
      </div>
    </section>
  );
}
