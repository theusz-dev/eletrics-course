/*
 * 23.1: voltage levels in decibels. dBV compares with 1 V RMS, dBu with
 * 0,775 V RMS (1 mW on 600 Ω). The named levels are typical values.
 */
export const DBU_REFERENCE = Math.sqrt(0.6);

export const toDb = (ratio: number) => 20 * Math.log10(ratio);
export const fromDb = (db: number) => 10 ** (db / 20);
export const toDbv = (volts: number) => toDb(volts);
export const toDbu = (volts: number) => toDb(volts / DBU_REFERENCE);

export interface Level {
  id: string;
  label: string;
  /** Typical RMS voltage (V). */
  volts: number;
  note: string;
}

export const LEVELS: Level[] = [
  {
    id: 'microfone',
    label: 'Microfone',
    volts: 0.005,
    note: 'Poucos milivolts: precisa de um pré-amplificador antes de qualquer outra coisa.',
  },
  {
    id: 'linha-domestica',
    label: 'Linha doméstica (−10 dBV)',
    volts: fromDb(-10),
    note: 'Saída de TV, toca-discos com pré embutido e aparelhos de som.',
  },
  {
    id: 'linha-profissional',
    label: 'Linha profissional (+4 dBu)',
    volts: DBU_REFERENCE * fromDb(4),
    note: 'Mesas e equipamentos de estúdio e de palco.',
  },
  {
    id: 'alto-falante',
    label: 'Alto-falante (1 W em 8 Ω)',
    volts: Math.sqrt(8),
    note: 'Aqui já não basta tensão: o alto-falante pede corrente, e é o amplificador de potência que entrega.',
  },
];

/** The named level closest to a voltage (in dB). */
export function nearestLevel(volts: number): Level {
  return LEVELS.reduce((best, l) =>
    Math.abs(toDb(volts / l.volts)) < Math.abs(toDb(volts / best.volts)) ? l : best,
  );
}
