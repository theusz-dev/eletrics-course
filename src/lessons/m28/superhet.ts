/**
 * Lesson 28.6: a medium-wave superheterodyne receiver. The local oscillator
 * runs 455 kHz above the dial, so the wanted station always lands on the
 * 455 kHz intermediate frequency (IF); a station 910 kHz above the dial (the
 * image) lands there too, and only the tuned circuit before the mixer (the
 * preselector) can keep it out. Station levels are made up for the lesson.
 */
import { rejectionDb } from './sinais';

export const IF = 455e3;
/** Half width of the IF filter (Hz): a 9 kHz wide ceramic filter. */
export const IF_HALF = 4.5e3;
/** Band of the dial (Hz). */
export const DIAL_MIN = 530e3;
export const DIAL_MAX = 1700e3;

export interface Station {
  id: string;
  label: string;
  frequency: number;
  /** Level at the antenna, dB relative to 1 µV (dBµV). */
  level: number;
  content: string;
}

export const STATIONS: Station[] = [
  { id: 'e580', label: 'Estação 580', frequency: 580e3, level: 62, content: 'notícias' },
  { id: 'e700', label: 'Estação 700', frequency: 700e3, level: 42, content: 'música sertaneja' },
  { id: 'e890', label: 'Estação 890', frequency: 890e3, level: 55, content: 'futebol' },
  {
    id: 'e1050',
    label: 'Estação 1050',
    frequency: 1050e3,
    level: 48,
    content: 'programa religioso',
  },
  { id: 'e1270', label: 'Estação 1270', frequency: 1270e3, level: 52, content: 'entrevista' },
  {
    id: 'e1610',
    label: 'Estação 1610',
    frequency: 1610e3,
    level: 66,
    content: 'rádio local, a 2 km',
  },
];

export const localOscillator = (dial: number) => dial + IF;
export const imageOf = (dial: number) => dial + 2 * IF;

export interface Heard {
  station: Station;
  /** Level after the preselector, dBµV. */
  level: number;
  /** How it got through: the wanted channel or the image. */
  via: 'sintonia' | 'imagem';
}

/**
 * Every station that reaches the IF filter when the dial is at `dial` (Hz)
 * and the preselector has quality factor `q` (0 = no preselector).
 */
export function heard(dial: number, q: number): Heard[] {
  const lo = localOscillator(dial);
  const out: Heard[] = [];
  for (const s of STATIONS) {
    const ifOut = Math.abs(s.frequency - lo);
    if (Math.abs(ifOut - IF) > IF_HALF) continue;
    const via = s.frequency < lo ? 'sintonia' : 'imagem';
    const loss = q > 0 ? rejectionDb(s.frequency, dial, q) : 0;
    out.push({ station: s, level: s.level - loss, via });
  }
  return out.sort((a, b) => b.level - a.level);
}

/** A station is heard clearly if it beats everything else by 20 dB. */
export const CLEAR_DB = 20;
/** Below this the receiver only hisses (dBµV). */
export const NOISE_DB = 20;

export interface Reception {
  kind: 'nada' | 'limpo' | 'interferencia' | 'imagem';
  main?: Heard;
  other?: Heard;
}

export function reception(dial: number, q: number): Reception {
  const list = heard(dial, q).filter((h) => h.level > NOISE_DB);
  const [main, other] = list;
  if (!main) return { kind: 'nada' };
  if (!other || main.level - other.level >= CLEAR_DB)
    return main.via === 'imagem' ? { kind: 'imagem', main } : { kind: 'limpo', main };
  return { kind: 'interferencia', main, other };
}
