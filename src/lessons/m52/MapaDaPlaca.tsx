/*
 * Lesson 52.2: the undocumented board seen from the top. Pick a part, read
 * its marking, package and the traces around it, and say what it is. With
 * every part identified, the block diagram appears.
 */
import { useId, useState } from 'react';
import { BLOCOS, FUNCOES, PECAS, PLACA, acertos, type Funcao } from './placa';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m52.css';

/** Traces drawn on the map (mm), just to show where things connect. */
const TRILHAS: [number, number][][] = [
  [
    [9.5, 20],
    [16, 20],
    [16, 15.2],
  ],
  [
    [19.5, 12],
    [28, 12],
    [34, 18],
  ],
  [
    [46, 20],
    [56, 14],
    [59.5, 14],
  ],
  [
    [46, 28],
    [56, 36],
    [59.5, 36],
  ],
  [
    [64.5, 35],
    [75, 35],
    [75, 44],
  ],
  [
    [34, 28],
    [24, 40.7],
  ],
  [
    [22.5, 42],
    [9.5, 30],
  ],
  [
    [46, 24],
    [68.5, 22],
  ],
  [
    [46, 30],
    [52, 43.5],
  ],
];

export default function MapaDaPlaca() {
  const titleId = useId();
  const [sel, setSel] = useState('U1');
  const [resp, setResp] = useState<Record<string, Funcao | undefined>>({});
  const p = PECAS.find((x) => x.ref === sel)!;
  const r = resp[sel];
  const ok = acertos(resp);
  const done = ok === PECAS.length;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Placa sem documentação</p>
        <h3 className="lw__title" id={titleId}>
          Mapeie a placa
        </h3>
        <p className="lw__lead">
          Toque numa peça para ler a marcação com a lupa e ver as trilhas em volta. Diga o que ela
          é. Com todas identificadas, o diagrama de blocos aparece.
        </p>
      </div>
      <div className="lw__body">
        <svg
          className="re__board"
          viewBox={`-2 -2 ${PLACA.largura + 4} ${PLACA.altura + 4}`}
          role="group"
          aria-label="Placa vista de cima. Use as peças como botões."
        >
          <rect
            x={0}
            y={0}
            width={PLACA.largura}
            height={PLACA.altura}
            rx={2}
            fill="#0b4424"
            stroke="#062a16"
            strokeWidth={0.6}
          />
          {[
            [3, 3],
            [77, 3],
            [3, 47],
            [77, 47],
          ].map(([x, y]) => (
            <circle
              key={`${x}-${y}`}
              cx={x}
              cy={y}
              r={1.6}
              fill="#1a1a1a"
              stroke="#c9b77a"
              strokeWidth={0.5}
            />
          ))}
          {TRILHAS.map((t, i) => (
            <polyline
              key={i}
              points={t.map(([x, y]) => `${x},${y}`).join(' ')}
              fill="none"
              stroke="#2f7a4a"
              strokeWidth={0.6}
              strokeLinejoin="round"
            />
          ))}
          {[30, 36, 42].map((x, i) => (
            <g key={x} aria-hidden="true">
              <rect x={x - 1.5} y={40.7} width={3} height={2.6} rx={0.4} fill="#1d1f22" />
              <text x={x} y={45.6} fontSize={1.8} textAnchor="middle">
                Q{i + 2}
              </text>
            </g>
          ))}
          {PECAS.map((q) => {
            const [w, h] = q.size;
            const cls = [
              're__part',
              q.ref === sel ? 're__part--sel' : '',
              resp[q.ref] === q.funcao ? 're__part--ok' : '',
            ]
              .filter(Boolean)
              .join(' ');
            const fill =
              q.funcao === 'pads' ? '#b89a4a' : q.funcao === 'conector' ? '#2864b8' : '#1d1f22';
            return (
              <g
                key={q.ref}
                className={cls}
                role="button"
                tabIndex={0}
                aria-pressed={q.ref === sel}
                aria-label={`${q.ref}${resp[q.ref] === q.funcao ? ', identificada' : ''}`}
                onClick={() => setSel(q.ref)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSel(q.ref);
                  }
                }}
                data-peca={q.ref}
              >
                <rect
                  x={q.at[0] - w / 2}
                  y={q.at[1] - h / 2}
                  width={w}
                  height={h}
                  rx={0.6}
                  fill={fill}
                />
                <text
                  x={q.at[0]}
                  y={w < 4 ? q.at[1] + h / 2 + 2.3 : q.at[1] + 1}
                  fontSize={w < 4 ? 1.8 : 2.6}
                  textAnchor="middle"
                >
                  {q.ref}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="re__card" aria-live="polite">
          <h4>
            {p.ref}: {p.encapsulamento}
          </h4>
          <p>
            <strong>Marcação:</strong>{' '}
            <span className="emb__mono" data-marcacao>
              {p.marcacao}
            </span>
          </p>
          <p>
            <strong>Trilhas:</strong> {p.pistas}
          </p>
        </div>

        <fieldset className="lw__group">
          <legend className="lw__legend">O que é {p.ref}?</legend>
          <div className="lw__choices">
            {FUNCOES.map((f) => (
              <label key={f.id} className="lw__choice">
                <input
                  type="radio"
                  name={`funcao-${p.ref}`}
                  checked={r === f.id}
                  onChange={() => setResp((x) => ({ ...x, [p.ref]: f.id }))}
                />
                {f.texto}
              </label>
            ))}
          </div>
        </fieldset>
        {r && (
          <p
            className={`lw__status ${r === p.funcao ? 'lw__status--ok' : 'lw__status--danger'}`}
            data-identificacao={r === p.funcao ? 'certo' : 'errado'}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            {r === p.funcao
              ? p.descoberta
              : 'Ainda não. Releia a marcação e veja para onde vão as trilhas.'}
          </p>
        )}

        <p className="lw__note" data-identificadas>
          Peças identificadas: {ok} de {PECAS.length}
        </p>
        {done && (
          <div className="re__card" data-diagrama>
            <h4>Diagrama de blocos</h4>
            <ul className="re__blocks">
              {BLOCOS.map((b) => (
                <li key={`${b.de}-${b.para}`}>
                  {b.de} → {b.para}: {b.como}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
