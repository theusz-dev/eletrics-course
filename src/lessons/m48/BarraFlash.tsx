/*
 * Module 48: how much of a microcontroller's flash a build takes, as a bar.
 * Past 100 % the bar turns red: the firmware does not fit.
 */
import { bytes } from './medidas';

export interface BarraFlashProps {
  flash: number;
  /** Flash of the part, in bytes. */
  limite: number;
  rotulo: string;
}

export default function BarraFlash({ flash, limite, rotulo }: BarraFlashProps) {
  const f = flash / limite;
  const pct = Math.min(100, f * 100);
  return (
    <div
      className="emb__bar"
      role="img"
      aria-label={`${rotulo}: ${bytes(flash)}, ${Math.round(f * 100).toLocaleString('pt-BR')} % de ${bytes(limite)}`}
    >
      <span
        className={f > 1 ? 'emb__seg-danger' : 'emb__seg-a'}
        style={{ width: `${Math.max(pct, 0.5)}%` }}
      />
    </div>
  );
}
