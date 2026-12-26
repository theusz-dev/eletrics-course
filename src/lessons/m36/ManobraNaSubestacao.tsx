/*
 * Lesson 36.7: release a 138 kV line for maintenance by operating its bay:
 * breaker, disconnectors and earthing switch, with or without interlocks.
 */
import { useId, useState } from 'react';
import {
  carriesLoad,
  IN_SERVICE,
  lineLive,
  operate,
  releasedForWork,
  SWITCH_LABELS,
  type Bay,
  type SwitchId,
} from './subestacao';
import '../m00/widget.css';
import './m36.css';

const W = 640;
const H = 150;
const ORDER: SwitchId[] = ['S1', 'DJ', 'S2'];
const XS = { S1: 150, DJ: 280, S2: 410 } as const;
const Y = 60;

/** Blade of a switch: closed lies on the line, open is lifted. */
function Blade({ x, closed, label }: { x: number; closed: boolean; label: string }) {
  return (
    <g>
      <circle cx={x - 24} cy={Y} r={3} className="m36__ponto" />
      <line
        x1={x - 24}
        y1={Y}
        x2={x + 24}
        y2={closed ? Y : Y - 26}
        stroke="#e8edf0"
        strokeWidth={3}
      />
      <circle cx={x + 24} cy={Y} r={3} className="m36__ponto" />
      <text x={x} y={Y + 26} textAnchor="middle" className="m36__forte">
        {label}
      </text>
    </g>
  );
}

export default function ManobraNaSubestacao() {
  const titleId = useId();
  const [bay, setBay] = useState<Bay>(IN_SERVICE);
  const [interlocks, setInterlocks] = useState(true);
  const [log, setLog] = useState<{ text: string; kind: 'ok' | 'recusa' | 'acidente' }[]>([]);

  const act = (id: SwitchId) => {
    const r = operate(bay, id, interlocks);
    setBay(r.bay);
    setLog([
      ...log,
      { text: r.message, kind: r.refused ? 'recusa' : r.bay.accident ? 'acidente' : 'ok' },
    ]);
  };
  const remote = () => {
    setBay({ ...bay, remoteOpen: true });
    setLog([
      ...log,
      {
        text: 'O operador da outra subestação confirmou: a outra ponta da linha está aberta.',
        kind: 'ok',
      },
    ]);
  };
  const reset = () => {
    setBay(IN_SERVICE);
    setLog([]);
  };
  const live = lineLive(bay);
  const busColor = '#ffb84a';
  const lineColor = live ? '#ffb84a' : '#5ad08a';
  const done = releasedForWork(bay);
  const state = bay.accident ? 'acidente' : done ? 'liberada' : 'em-andamento';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Manobra</p>
        <h3 className="lw__title" id={titleId}>
          Libere a linha para a equipe de manutenção
        </h3>
        <p className="lw__lead">
          A linha de 138 kV sai da barra da subestação passando pela seccionadora de barra, pelo
          disjuntor e pela seccionadora de linha. Deixe a linha aberta nas duas pontas e aterrada.
        </p>
      </div>
      <div className="lw__body">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="m36__tela"
          role="img"
          aria-label={`Barra, ${ORDER.map((id) => `${id} ${bay[id] ? 'fechada' : 'aberta'}`).join(', ')}, chave de terra ${bay.ST ? 'fechada' : 'aberta'}. Linha ${live ? 'energizada' : 'desenergizada'}.`}
        >
          <line x1={40} x2={40} y1={20} y2={110} stroke={busColor} strokeWidth={6} />
          <text x={40} y={130} textAnchor="middle">
            Barra
          </text>
          <line x1={40} x2={XS.S1 - 24} y1={Y} y2={Y} stroke={busColor} strokeWidth={2.5} />
          <line
            x1={XS.S1 + 24}
            x2={XS.DJ - 24}
            y1={Y}
            y2={Y}
            stroke={bay.S1 ? busColor : '#5ad08a'}
            strokeWidth={2.5}
          />
          <line
            x1={XS.DJ + 24}
            x2={XS.S2 - 24}
            y1={Y}
            y2={Y}
            stroke={bay.S1 && bay.DJ ? busColor : '#5ad08a'}
            strokeWidth={2.5}
          />
          <line x1={XS.S2 + 24} x2={W - 30} y1={Y} y2={Y} stroke={lineColor} strokeWidth={2.5} />
          <Blade x={XS.S1} closed={bay.S1} label="S1" />
          <rect
            x={XS.DJ - 16}
            y={Y - 34}
            width={32}
            height={22}
            rx={3}
            fill={bay.DJ ? '#c4231c' : '#2e8b57'}
          />
          <Blade x={XS.DJ} closed={bay.DJ} label="DJ" />
          <Blade x={XS.S2} closed={bay.S2} label="S2" />
          {/* Earthing switch from the line to ground. */}
          <line x1={510} x2={510} y1={Y} y2={Y + 14} stroke={lineColor} strokeWidth={2} />
          <line
            x1={510}
            y1={Y + 14}
            x2={bay.ST ? 510 : 530}
            y2={Y + 40}
            stroke="#e8edf0"
            strokeWidth={3}
          />
          <path d={`M496,${Y + 44} h28 M501,${Y + 49} h18 M506,${Y + 54} h8`} stroke="#9aa4ab" />
          <text x={540} y={Y + 34}>
            ST
          </text>
          <text x={W - 30} y={Y - 10} textAnchor="end">
            {live ? 'Linha energizada' : 'Linha sem tensão'}
          </text>
          {bay.accident && (
            <text x={W / 2} y={18} textAnchor="middle" className="m36__forte" fill="#ff6a4a">
              Acidente
            </text>
          )}
          {carriesLoad(bay) && (
            <text x={W / 2} y={H - 8} textAnchor="middle">
              Corrente de carga passando
            </text>
          )}
        </svg>
        <div className="m36__chaves">
          {(['S1', 'DJ', 'S2', 'ST'] as SwitchId[]).map((id) => (
            <button
              key={id}
              type="button"
              className="m36__chave"
              aria-pressed={bay[id]}
              disabled={!!bay.accident}
              onClick={() => act(id)}
            >
              <span>{SWITCH_LABELS[id]}</span>
              <strong>{bay[id] ? 'Fechada' : 'Aberta'}</strong>
            </button>
          ))}
          <button
            type="button"
            className="m36__chave"
            aria-pressed={bay.remoteOpen}
            disabled={bay.remoteOpen || !!bay.accident}
            onClick={remote}
          >
            <span>Pedir a abertura da outra ponta</span>
            <strong>{bay.remoteOpen ? 'Aberta' : 'Fechada'}</strong>
          </button>
        </div>
        <div className="lw__controls">
          <label className="lw__check">
            <input
              type="checkbox"
              checked={interlocks}
              onChange={(e) => setInterlocks(e.target.checked)}
            />
            Intertravamentos ligados
          </label>
          <button type="button" className="lw__btn" onClick={reset}>
            Recomeçar
          </button>
        </div>
        {log.length > 0 && (
          <ol className="m36__registro" aria-live="polite">
            {log.map((l, k) => (
              <li
                key={k}
                className={`lw__status ${l.kind === 'ok' ? '' : l.kind === 'recusa' ? 'lw__status--warn' : 'lw__status--danger'}`}
              >
                {k + 1}. {l.text}
              </li>
            ))}
          </ol>
        )}
        <div role="status" data-manobra={state}>
          {done && (
            <p className="lw__status lw__status--ok">
              Linha liberada: aberta nas duas pontas, com corte visível nas seccionadoras e
              aterrada. A equipe ainda instala o aterramento temporário no local do serviço antes de
              tocar nos cabos.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
