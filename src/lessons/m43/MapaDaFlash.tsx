/*
 * The flash of lesson 43.7 as a strip: what ends up in each app partition and
 * which one the bootloader starts.
 */
import type { OtaFault, OtaResult } from './ota';

type Kind = 'boa' | 'vazia' | 'ruim';

function second(r: OtaResult, fault: OtaFault): { text: string; kind: Kind; fill: number } {
  if (fault === 'energia') return { text: '61 % gravados', kind: 'vazia', fill: 0.61 };
  if (fault === 'corrompida') return { text: 'imagem corrompida', kind: 'ruim', fill: 1 };
  if (fault === 'assinatura')
    return {
      text: r.end === 'invadido' ? 'firmware de outra pessoa' : 'sem assinatura, recusada',
      kind: 'ruim',
      fill: 1,
    };
  if (fault === 'trava' || fault === 'sem-rede')
    return {
      text: r.end === 'rollback' ? 'v1.5.0, inválida' : 'v1.5.0, com defeito',
      kind: 'ruim',
      fill: 1,
    };
  return { text: 'v1.5.0, válida', kind: 'boa', fill: 1 };
}

export default function MapaDaFlash({ r, fault }: { r: OtaResult; fault: OtaFault }) {
  const b = second(r, fault);
  const slots = [
    { id: 'ota_0', x: 186, text: 'v1.4.0, válida', kind: 'boa' as Kind, fill: 1 },
    { id: 'ota_1', x: 446, ...b },
  ];
  const target = slots.find((s) => s.id === r.slot)!.x + 125;
  return (
    <div className="emb__scroll" tabIndex={0} role="region" aria-label="Mapa da flash">
      <svg
        className="m43__svg m43__flash"
        viewBox="0 0 704 136"
        role="img"
        aria-label={`No fim, ota_0 tem ${slots[0]!.text}; ota_1 tem ${b.text}. O bootloader liga ${r.slot}.`}
      >
        <path
          className="m43__aponta"
          d={`M131 50 V30 Q131 18 143 18 H${target - 12} Q${target} 18 ${target} 30 V40`}
        />
        <path className="m43__aponta-ponta" d={`M${target} 50 l-6 -11 h12 z`} />
        <text className="m43__flash-dica" x={156} y={12}>
          o bootloader liga {r.slot}
        </text>
        {[
          { x: 8, w: 84, name: 'nvs', sub: 'configuração' },
          { x: 98, w: 82, name: 'otadata', sub: 'qual ligar' },
        ].map((p) => (
          <g key={p.name} className="m43__part">
            <rect x={p.x} y={52} width={p.w} height={64} rx={7} />
            <text x={p.x + p.w / 2} y={81} className="m43__part-nome">
              {p.name}
            </text>
            <text x={p.x + p.w / 2} y={99}>
              {p.sub}
            </text>
          </g>
        ))}
        {slots.map((s) => (
          <g
            key={s.id}
            className={`m43__part m43__part--${s.kind}${s.id === r.slot ? ' m43__part--roda' : ''}`}
          >
            <rect x={s.x} y={52} width={250} height={64} rx={7} />
            <rect
              className="m43__part-cheio"
              x={s.x}
              y={52}
              width={250 * s.fill}
              height={64}
              rx={7}
            />
            <text x={s.x + 125} y={81} className="m43__part-nome">
              {s.id}
              {s.id === r.slot ? ' · rodando' : ''}
            </text>
            <text x={s.x + 125} y={101}>
              {s.text}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
