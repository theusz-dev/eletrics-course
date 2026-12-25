/**
 * The study board of module 27 drawn from above, as a board viewer shows it
 * (lessons 27.3, 27.4 and 27.5). Parts are buttons; the caller decides what
 * a click does and how each part is tinted.
 */
import type { KeyboardEvent, ReactNode } from 'react';
import { BOARD, PARTS, type BoardPart, type NetId } from './placa';

const S = 10;

export interface PlacaSvgProps {
  label: string;
  selected?: string | undefined;
  /** Parts on this net are outlined. */
  net?: NetId | undefined;
  /** Fill of a part, or undefined for the default of its kind. */
  tint?: (part: BoardPart) => string | undefined;
  onSelect?: (ref: string) => void;
  /** Accessible name of each part button. */
  describe?: (part: BoardPart) => string;
  /** Parts not drawn (taken off the board). */
  removed?: readonly string[];
  /** Drawn under the parts (heat map, stains). */
  under?: ReactNode;
  /** Drawn over the parts. */
  over?: ReactNode;
}

export default function PlacaSvg({
  label,
  selected,
  net,
  tint,
  onSelect,
  describe,
  removed = [],
  under,
  over,
}: PlacaSvgProps) {
  const w = BOARD.width * S;
  const h = BOARD.height * S;
  const key = (ref: string) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect?.(ref);
    }
  };
  return (
    <svg className="placa27" viewBox={`-6 -6 ${w + 12} ${h + 12}`} role="group" aria-label={label}>
      <rect x={0} y={0} width={w} height={h} rx={28} className="placa27__pcb" />
      {/* Screw holes and the outline of the shield frame. */}
      {[
        [12, 12],
        [w - 12, h - 12],
        [w - 12, 12],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={7} className="placa27__furo" />
      ))}
      <rect x={190} y={60} width={460} height={230} rx={8} className="placa27__blindagem" />
      {under}
      {PARTS.filter((p) => !removed.includes(p.ref)).map((p) => {
        const pw = p.size[0] * S;
        const ph = p.size[1] * S;
        const x = p.at[0] * S - pw / 2;
        const y = p.at[1] * S - ph / 2;
        const onNet = net !== undefined && Object.values(p.pins).includes(net);
        const fill = tint?.(p);
        const small = pw < 22;
        return (
          <g
            key={p.ref}
            className="placa27__peca"
            data-ref={p.ref}
            data-kind={p.kind}
            data-net={onNet ? 'sim' : undefined}
            data-selected={selected === p.ref ? 'sim' : undefined}
            {...(onSelect
              ? {
                  role: 'button',
                  tabIndex: 0,
                  'aria-pressed': selected === p.ref,
                  'aria-label': describe ? describe(p) : `${p.ref}: ${p.name}`,
                  onClick: () => onSelect(p.ref),
                  onKeyDown: key(p.ref),
                }
              : {})}
          >
            {/* A larger, invisible target for fingers. */}
            <rect x={x - 6} y={y - 6} width={pw + 12} height={ph + 12} className="placa27__alvo" />
            <rect
              x={x}
              y={y}
              width={pw}
              height={ph}
              rx={p.kind === 'ic' ? 3 : 1.5}
              className="placa27__corpo"
              style={fill ? { fill } : undefined}
            />
            {p.kind === 'capacitor' && (
              <>
                <rect x={x} y={y} width={pw * 0.22} height={ph} className="placa27__terminal" />
                <rect
                  x={x + pw * 0.78}
                  y={y}
                  width={pw * 0.22}
                  height={ph}
                  className="placa27__terminal"
                />
              </>
            )}
            <text
              x={p.at[0] * S}
              y={small ? y - 3 : p.at[1] * S + 4}
              className={small ? 'placa27__ref placa27__ref--fora' : 'placa27__ref'}
            >
              {p.ref}
            </text>
          </g>
        );
      })}
      {over}
    </svg>
  );
}
