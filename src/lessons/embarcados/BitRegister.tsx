/*
 * A register as a row of clickable bits, most significant first. Shared by
 * the embedded systems track. Bits in `mask` get a copper underline, bits in
 * `changed` an outline; `names` labels bits (or fields) under the number.
 */
import { bit, toHex, type Width } from './bits';

export interface BitRegisterProps {
  value: number;
  bits?: Width;
  /** Accessible name of the register, like "GPIOA->ODR". */
  label: string;
  onToggle?: (n: number) => void;
  mask?: number;
  changed?: number;
  names?: Partial<Record<number, string>>;
}

export default function BitRegister({
  value,
  bits = 8,
  label,
  onToggle,
  mask = 0,
  changed = 0,
  names = {},
}: BitRegisterProps) {
  const order = Array.from({ length: bits }, (_, i) => bits - 1 - i);
  const rows: number[][] = [];
  const perRow = bits === 32 ? 16 : 8;
  for (let i = 0; i < order.length; i += perRow) rows.push(order.slice(i, i + perRow));
  return (
    <div className="emb__reg" role="group" aria-label={label}>
      {rows.map((row, r) => (
        <div key={r} className={`emb__reg-row${bits === 32 ? ' emb__reg-row--32' : ''}`}>
          {row.map((n) => {
            const on = bit(value, n) === 1;
            const cls = [
              'emb__bit',
              bit(mask, n) ? 'emb__bit--mask' : '',
              bit(changed, n) ? 'emb__bit--changed' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <button
                key={n}
                type="button"
                className={cls}
                aria-pressed={on}
                disabled={!onToggle}
                onClick={() => onToggle?.(n)}
              >
                <span className="sr-only">{`Bit ${n}${names[n] ? ` (${names[n]})` : ''}, valor `}</span>
                {on ? '1' : '0'}
                <small aria-hidden="true">{names[n] ?? n}</small>
              </button>
            );
          })}
        </div>
      ))}
      <p className="emb__reg-caption">
        <span>{label}</span>
        <span className="emb__mono" data-reg-hex>
          {toHex(value, bits)}
        </span>
      </p>
    </div>
  );
}
