/**
 * The LoRaWAN network as a drawing (lesson 49.6): the station in the field,
 * two gateways on towers, and the three servers. The message of the current
 * step travels along its path; a failure stops it with a red cross.
 */
import type { No, Passo } from './lorawan';
import { NOS } from './lorawan';

const POS: Record<No, [number, number]> = {
  dispositivo: [74, 196],
  gateway: [262, 118],
  rede: [470, 150],
  join: [640, 74],
  aplicacao: [640, 226],
};

/** Device messages always go through the gateways, in both directions. */
function caminho(p: Passo): [number, number][] {
  const fora = (n: No) => n === 'dispositivo' || n === 'gateway';
  const pts: No[] = [p.de];
  if (fora(p.de) !== fora(p.para) || p.de === 'dispositivo' || p.para === 'dispositivo') {
    const ida: No[] = ['dispositivo', 'gateway', 'rede', 'aplicacao'];
    const a = ida.indexOf(p.de);
    const b = ida.indexOf(p.para);
    const passo = a < b ? 1 : -1;
    for (let i = a + passo; i !== b; i += passo) pts.push(ida[i]!);
  }
  pts.push(p.para);
  return pts.map((n) => POS[n]);
}

const d = (pts: [number, number][]) => `M${pts.map((q) => q.join(' ')).join(' L')}`;

function Torre({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-16 78 L-4 0 M16 78 L4 0" className="z49__torre" />
      <path
        d="M-13 60 L10 42 M13 60 L-10 42 M-10 42 L7 22 M10 42 L-7 22 M-13 60 H13 M-10 42 H10 M-7 22 H7"
        className="z49__torre z49__torre--fina"
      />
      <rect x={-9} y={-4} width={18} height={13} rx={2.5} className="z49__caixa" />
      <path d="M0 -4 V-26" className="z49__torre" />
      <circle cx={0} cy={-27} r={2.6} className="z49__luz" />
    </g>
  );
}

function Servidor({ x, y, on }: { x: number; y: number; on: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x={-34}
        y={-26}
        width={68}
        height={52}
        rx={7}
        className={`z49__rack ${on ? 'z49__rack--on' : ''}`}
      />
      {[-19, -3, 13].map((v) => (
        <g key={v}>
          <rect x={-28} y={v} width={56} height={11} rx={2.5} className="z49__gaveta" />
          <circle cx={-21} cy={v + 5.5} r={2} className="z49__luz" />
          <path d={`M-4 ${v + 5.5} H22`} className="z49__fenda" />
        </g>
      ))}
    </g>
  );
}

export default function MapaDaRede({ passo, n }: { passo?: Passo; n: number }) {
  const on = (id: No) => passo?.de === id || passo?.para === id;
  const falhou = passo?.estado === 'falha';
  const pts = passo ? caminho(passo) : [];
  // A failed radio message dies in the air; a refused one dies at the server that refuses it.
  const fim: [number, number] | undefined = !passo
    ? undefined
    : passo.de === 'dispositivo'
      ? [(POS.dispositivo[0] + POS.gateway[0]) / 2, (POS.dispositivo[1] + POS.gateway[1]) / 2]
      : POS[passo.de];
  const rota = falhou && passo?.de === 'dispositivo' ? [POS.dispositivo, fim!] : pts;
  const recusa = falhou && passo?.de !== 'dispositivo';

  return (
    <svg
      className="z49__mapa"
      viewBox="0 0 720 290"
      role="img"
      aria-label={
        passo
          ? `Mapa da rede. Passo ${n}: ${passo.titulo}, de ${nome(passo.de)} para ${nome(passo.para)}${falhou ? '. A mensagem para aqui' : ''}.`
          : 'Mapa da rede: a estação no campo fala por rádio com dois gateways, que usam a internet para chegar ao servidor de rede, ao de join e à aplicação.'
      }
    >
      <defs>
        <linearGradient id="z49-ceu" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="z49__ceu-a" />
          <stop offset="1" className="z49__ceu-b" />
        </linearGradient>
      </defs>
      <rect width={372} height={290} fill="url(#z49-ceu)" />
      <rect x={372} width={348} height={290} className="z49__nuvem" />
      <path d="M0 214 C80 178 150 190 220 204 S330 182 372 196 V290 H0Z" className="z49__morro" />
      <path d="M0 242 C90 216 190 234 260 228 S340 220 372 230 V290 H0Z" className="z49__campo" />
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M${14 + i * 44} 290 Q${44 + i * 42} 262 ${92 + i * 38} 240`}
          className="z49__sulco"
        />
      ))}
      <text x={14} y={24} className="z49__zona">
        Pelo ar, 915 a 928 MHz
      </text>
      <text x={706} y={24} textAnchor="end" className="z49__zona">
        Pela internet
      </text>

      <path d={d([POS.dispositivo, POS.gateway])} className="z49__elo z49__elo--ar" />
      <path d={d([POS.dispositivo, [338, 150]])} className="z49__elo z49__elo--ar" />
      <path d={d([POS.gateway, POS.rede, POS.join])} className="z49__elo" />
      <path d={d([[338, 150], POS.rede, POS.aplicacao])} className="z49__elo" />

      {passo && !recusa && (
        <path
          d={d(rota)}
          className={`z49__rota ${falhou ? 'z49__rota--bad' : ''}`}
          key={`r${n}${passo.titulo}`}
          pathLength={1}
        />
      )}

      {/* The station: pole, box, antenna. */}
      <g transform={`translate(${POS.dispositivo[0]} ${POS.dispositivo[1]})`}>
        <path d="M0 14 V60" className="z49__torre" />
        <path d="M0 -16 V-42" className="z49__antena" />
        <rect
          x={-17}
          y={-17}
          width={34}
          height={36}
          rx={4}
          className={`z49__caixa ${on('dispositivo') ? 'z49__caixa--on' : ''}`}
        />
        <rect x={-11} y={-11} width={13} height={22} rx={1.5} className="z49__placa" />
        <rect x={6} y={-9} width={6} height={18} rx={2} className="z49__pilha" />
      </g>
      <Torre x={338} y={150} s={0.8} />
      <Torre x={POS.gateway[0]} y={POS.gateway[1]} s={1.15} />
      <Servidor x={POS.rede[0]} y={POS.rede[1]} on={on('rede')} />
      <Servidor x={POS.join[0]} y={POS.join[1]} on={on('join')} />
      <Servidor x={POS.aplicacao[0]} y={POS.aplicacao[1]} on={on('aplicacao')} />

      {(
        [
          ['dispositivo', 74, 278],
          ['gateway', 300, 250],
          ['rede', 470, 196],
          ['join', 640, 120],
          ['aplicacao', 640, 272],
        ] as const
      ).map(([id, x, y]) => (
        <text key={id} x={x} y={y} textAnchor="middle" className="z49__rotulo">
          {nome(id)}
        </text>
      ))}

      {passo && !falhou && (
        <g
          key={`p${n}${passo.titulo}`}
          className="z49__pacote"
          style={{ offsetPath: `path('${d(pts)}')` }}
        >
          <rect x={-13} y={-9} width={26} height={18} rx={3} />
          <path d="M-13 -7 L0 3 L13 -7" />
        </g>
      )}
      {falhou && fim && (
        <g transform={`translate(${fim[0]} ${fim[1]})`} className="z49__cruz">
          <circle r={15} />
          <path d="M-6 -6 L6 6 M6 -6 L-6 6" />
        </g>
      )}
    </svg>
  );
}

const nome = (id: No) => NOS.find((x) => x.id === id)!.nome;
