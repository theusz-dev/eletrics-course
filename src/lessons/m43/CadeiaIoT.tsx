/*
 * The chain of lesson 43.1 as a drawing: readings travel to the cloud, commands
 * travel back, and a broken link stops both. Buffers fill up where a design
 * choice keeps the data.
 */
import type { ReactElement } from 'react';
import { BLOCKS, type Block, type Design } from './arquitetura';

const ICONS: Record<'device' | Block, ReactElement> = {
  device: (
    <>
      <circle r="15" />
      <path d="M-9 7 A11.5 11.5 0 1 1 9 7" />
      <path d="M0 2 L6 -6" />
      <circle r="2" className="m43__ico-cheio" cy="2" />
    </>
  ),
  wifi: (
    <>
      <rect x="-15" y="3" width="30" height="11" rx="3" />
      <path d="M-9 3 V-10 M9 3 V-10 M-4 -4 a6 6 0 0 1 8 0 M-7 -8 a10 10 0 0 1 14 0" />
      <circle r="1.5" className="m43__ico-cheio" cx="-9" cy="8.5" />
      <circle r="1.5" className="m43__ico-cheio" cx="-4" cy="8.5" />
    </>
  ),
  internet: (
    <>
      <circle r="14" />
      <ellipse rx="6" ry="14" />
      <path d="M-14 0 H14 M-12 -7 H12 M-12 7 H12" />
    </>
  ),
  broker: (
    <>
      <rect x="-14" y="-12" width="28" height="24" rx="4" />
      <path d="M-8 -4 H6 M3 -7 L6 -4 L3 -1 M8 5 H-6 M-3 2 L-6 5 L-3 8" />
    </>
  ),
  backend: (
    <>
      <rect x="-14" y="-14" width="28" height="8" rx="2" />
      <rect x="-14" y="-4" width="28" height="8" rx="2" />
      <rect x="-14" y="6" width="28" height="8" rx="2" />
      <path d="M-2 -10 H9 M-2 0 H9 M-2 10 H9" />
      <circle r="1.5" className="m43__ico-cheio" cx="-9" cy="-10" />
      <circle r="1.5" className="m43__ico-cheio" cx="-9" />
      <circle r="1.5" className="m43__ico-cheio" cx="-9" cy="10" />
    </>
  ),
  app: (
    <>
      <rect x="-9" y="-15" width="18" height="30" rx="3.5" />
      <path d="M-9 -10 H9 M-9 9 H9 M-5 4 L-2 -1 L1 2 L5 -5" />
    </>
  ),
};

const X0 = 62;
const GAP = 124;
const Y = 62;

export default function CadeiaIoT({ down, design }: { down: ReadonlySet<Block>; design: Design }) {
  const nodes: { id: 'device' | Block; lines: string[] }[] = [
    { id: 'device', lines: ['Termostato'] },
    { id: 'wifi', lines: ['Roteador'] },
    { id: 'internet', lines: ['Internet'] },
    { id: 'broker', lines: ['Broker MQTT'] },
    { id: 'backend', lines: ['Servidor'] },
    { id: 'app', lines: ['Aplicativo'] },
  ];
  const off = (id: 'device' | Block) => id !== 'device' && down.has(id);
  const first = nodes.findIndex((n) => off(n.id));
  const last = nodes.findLastIndex((n) => off(n.id));
  const uplinkDown = down.has('wifi') || down.has('internet') || down.has('broker');
  const names = BLOCKS.filter((b) => down.has(b.id)).map((b) => b.name);
  const queue =
    design.persistentSessions &&
    !down.has('broker') &&
    (down.has('wifi') || down.has('internet') || down.has('backend'));
  const label = names.length
    ? `Fora do ar: ${names.join(', ')}. As mensagens param nesse ponto.`
    : 'Todos os elos funcionando: as medidas vão do termostato ao aplicativo, e os comandos voltam.';
  const fila = (x: number, text: string) => (
    <g transform={`translate(${x} 118)`} className="m43__fila">
      <rect x={-46} y={0} width={92} height={34} rx={6} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          className="m43__fila-item"
          x={-37 + i * 15.5}
          y={6}
          width={12}
          height={8}
          rx={2}
        />
      ))}
      <text y={28}>{text}</text>
    </g>
  );
  return (
    <div className="emb__scroll" tabIndex={0} role="region" aria-label="Elos do produto">
      <svg className="m43__svg m43__cadeia" viewBox="0 0 744 160" role="img" aria-label={label}>
        {nodes.slice(1).map((n, i) => {
          const a = X0 + i * GAP + 30;
          const b = X0 + (i + 1) * GAP - 30;
          // Readings reach the first broken block; commands, the last one.
          const upOk = first < 0 || i + 1 < first;
          const backOk = last < 0 || i > last;
          const cut = off(n.id) || off(nodes[i]!.id);
          return (
            <g key={n.id}>
              <path
                className={`m43__elo${cut ? ' m43__elo--corte' : ''}`}
                d={`M${a} ${Y - 6} H${b}`}
              />
              <path
                className={`m43__elo${cut ? ' m43__elo--corte' : ''}`}
                d={`M${a} ${Y + 6} H${b}`}
              />
              {upOk && !cut && <path className="m43__fluxo" d={`M${a} ${Y - 6} H${b}`} />}
              {backOk && !cut && (
                <path className="m43__fluxo m43__fluxo--volta" d={`M${b} ${Y + 6} H${a}`} />
              )}
            </g>
          );
        })}
        {nodes.map((n, i) => (
          <g key={n.id} transform={`translate(${X0 + i * GAP} ${Y})`}>
            <g className={`m43__no${off(n.id) ? ' m43__no--fora' : ''}`}>
              <circle r={27} className="m43__no-base" />
              <g className="m43__ico">{ICONS[n.id]}</g>
              {off(n.id) && (
                <g transform="translate(20 -20)">
                  <circle r={9} className="m43__x" />
                  <path d="M-3.5 -3.5 L3.5 3.5 M3.5 -3.5 L-3.5 3.5" className="m43__x-risco" />
                </g>
              )}
            </g>
            <text y={44} className="m43__no-nome">
              {n.lines[0]}
            </text>
          </g>
        ))}
        <text x={8} y={14} className="m43__legenda m43__legenda--ida">
          medidas →
        </text>
        <text x={88} y={14} className="m43__legenda m43__legenda--volta">
          ← comandos
        </text>
        {design.localBuffer && uplinkDown && fila(X0, 'na flash')}
        {queue && fila(X0 + 3 * GAP, 'no broker')}
      </svg>
    </div>
  );
}
