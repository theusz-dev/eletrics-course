/*
 * A run of memory as byte boxes with their addresses, shared by the embedded
 * systems track. Cells owned by a variable are tinted, padding is dashed and
 * `target` (what a pointer points at) gets a copper outline.
 */
import { formatAddress, type Cell } from './memoria';

export interface MemoryViewProps {
  cells: readonly Cell[];
  label: string;
  /** Addresses to outline, like the bytes a pointer points at. */
  target?: readonly number[];
  /** Name of the pointer: an arrow over the first byte it points at. */
  pointer?: string;
  /** Addresses to paint red (written out of bounds, corrupted). */
  danger?: readonly number[];
  /** Owners painted in the second color, to tell two variables apart. */
  alt?: readonly string[];
  /** Hex digits of the address; 4 shows only the low half. */
  addressDigits?: number;
}

const hex2 = (v: number) => v.toString(16).toUpperCase().padStart(2, '0');

export default function MemoryView({
  cells,
  label,
  target = [],
  pointer,
  danger = [],
  alt = [],
  addressDigits = 4,
}: MemoryViewProps) {
  return (
    <div
      className={`emb__mem${pointer ? ' emb__mem--ponteiro' : ''}`}
      role="list"
      aria-label={label}
    >
      {cells.map((c) => {
        const cls = [
          'emb__cell',
          c.owner ? (alt.includes(c.owner) ? 'emb__cell--alt' : 'emb__cell--owned') : '',
          c.padding ? 'emb__cell--pad' : '',
          target.includes(c.address) ? 'emb__cell--target' : '',
          danger.includes(c.address) ? 'emb__cell--danger' : '',
        ]
          .filter(Boolean)
          .join(' ');
        const addr = formatAddress(c.address, 8).slice(-addressDigits);
        const val = c.padding ? '--' : c.value === null ? '??' : hex2(c.value);
        const who = c.padding ? 'preench.' : (c.owner ?? '');
        return (
          <div
            key={c.address}
            role="listitem"
            className={cls}
            data-ponteiro={pointer && c.address === Math.min(...target) ? pointer : undefined}
            data-addr={formatAddress(c.address)}
            aria-label={`Endereço ${formatAddress(c.address)}: ${
              c.padding ? 'preenchimento' : c.value === null ? 'valor desconhecido' : `0x${val}`
            }${c.owner ? `, ${c.owner}` : ''}`}
          >
            <small>{addressDigits < 8 ? `…${addr}` : addr}</small>
            <strong>{val}</strong>
            <em>{who || ' '}</em>
          </div>
        );
      })}
    </div>
  );
}
