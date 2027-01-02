/*
 * The core registers and NZCV flags of the module 46 simulator, with the
 * ones the last instruction changed highlighted.
 */
import { REG_NAMES, hex32, type Flags } from './cpu';

export function RegisterList({
  regs,
  changed = [],
  show,
  label,
}: {
  regs: readonly number[];
  changed?: readonly number[];
  show?: readonly number[];
  label: string;
}) {
  const idx = show ?? REG_NAMES.map((_, i) => i);
  return (
    <ul className="m46__regs" aria-label={label}>
      {idx.map((i) => (
        <li
          key={i}
          data-reg={REG_NAMES[i]}
          data-valor={regs[i]}
          data-mudou={changed.includes(i) ? 'sim' : 'nao'}
        >
          <span>{REG_NAMES[i]}</span>
          <span>{hex32(regs[i] ?? 0)}</span>
        </li>
      ))}
    </ul>
  );
}

export function FlagList({ f }: { f: Flags }) {
  const items: [keyof Flags, string][] = [
    ['n', 'N: negativo'],
    ['z', 'Z: zero'],
    ['c', 'C: carry'],
    ['v', 'V: overflow'],
  ];
  return (
    <p
      className="m46__flags"
      aria-label="Flags"
      data-flags={items.map(([k]) => (f[k] ? k.toUpperCase() : '-')).join('')}
    >
      {items.map(([k, name]) => (
        <span key={k} className={`m46__flag ${f[k] ? 'm46__flag--on' : ''}`} title={name}>
          {k.toUpperCase()}={f[k] ? 1 : 0}
        </span>
      ))}
    </p>
  );
}
