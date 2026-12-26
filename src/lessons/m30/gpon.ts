/**
 * Lesson 30.8: the optical power budget of a GPON link, downstream at
 * 1490 nm, from the OLT laser to the ONU. Typical values: an OLT of class
 * B+ sends between +1,5 dBm and +5 dBm (here +3 dBm), the ONU needs at
 * least −28 dBm and saturates above −8 dBm. Splitter losses are typical
 * datasheet values of PLC splitters with connectors; fiber 0,3 dB/km;
 * 0,5 dB for each connector pair and 0,1 dB for each fusion splice.
 */

export const OLT_DBM = 3;
export const SENSITIVITY = -28;
export const OVERLOAD = -8;
export const FIBER_DB_KM = 0.3;
export const CONNECTOR_DB = 0.5;
export const SPLICE_DB = 0.1;

export const SPLITTERS: Record<string, { label: string; ways: number; db: number }> = {
  '1': { label: 'Sem divisor', ways: 1, db: 0 },
  '2': { label: '1:2', ways: 2, db: 3.7 },
  '4': { label: '1:4', ways: 4, db: 7.3 },
  '8': { label: '1:8', ways: 8, db: 10.5 },
  '16': { label: '1:16', ways: 16, db: 13.7 },
  '32': { label: '1:32', ways: 32, db: 17.1 },
};

export interface Link {
  /** Splitter in the street cabinet or splice box. */
  first: string;
  /** Splitter in the terminal box on the pole (CTO). */
  second: string;
  km: number;
  connectors: number;
  splices: number;
  /** A drop cable bent too tight on its way into the house (dB). */
  bendDb: number;
  /** A dirty connector at the ONU (dB). */
  dirtyDb: number;
}

export interface Budget {
  items: { label: string; db: number }[];
  total: number;
  received: number;
  status: 'saturado' | 'bom' | 'limite' | 'los';
  /** Homes served by one OLT port. */
  homes: number;
}

/** Power in µW from dBm. */
export const microwatts = (dbm: number) => 1000 * 10 ** (dbm / 10);

export function budget(l: Link): Budget {
  const s1 = SPLITTERS[l.first]!;
  const s2 = SPLITTERS[l.second]!;
  const items = [
    { label: `Divisor do armário ou da caixa de emenda (${s1.label})`, db: s1.db },
    { label: `Divisor da caixa no poste (${s2.label})`, db: s2.db },
    {
      label: `Fibra: ${l.km.toLocaleString('pt-BR')} km × ${FIBER_DB_KM.toLocaleString('pt-BR')} dB/km`,
      db: l.km * FIBER_DB_KM,
    },
    {
      label: `${l.connectors} conexões × ${CONNECTOR_DB.toLocaleString('pt-BR')} dB`,
      db: l.connectors * CONNECTOR_DB,
    },
    {
      label: `${l.splices} emendas por fusão × ${SPLICE_DB.toLocaleString('pt-BR')} dB`,
      db: l.splices * SPLICE_DB,
    },
    { label: 'Dobra apertada no cabo drop', db: l.bendDb },
    { label: 'Conector sujo na ONU', db: l.dirtyDb },
  ].filter((i) => i.db > 0);
  const total = items.reduce((a, i) => a + i.db, 0);
  const received = OLT_DBM - total;
  const status =
    received > OVERLOAD
      ? 'saturado'
      : received >= -25
        ? 'bom'
        : received >= SENSITIVITY
          ? 'limite'
          : 'los';
  return { items, total, received, status, homes: s1.ways * s2.ways };
}
