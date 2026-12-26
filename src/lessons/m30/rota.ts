/**
 * Lesson 30.9: following the light from the box on the pole (CTO) to the
 * ONU with an optical power meter and a red-light pen (VFL). The route has
 * five points where the meter can be plugged in; each fault adds a loss
 * between two of them. Readings are at 1490 nm and typical.
 */

export const POINTS = [
  'Porta da caixa no poste (CTO)',
  'Fim do drop, na fachada (depois do grampo)',
  'Saída da caixa de terminação na parede (PTO)',
  'Ponta do cordão óptico, na ONU',
] as const;

/** Reading at the CTO port on a healthy link (dBm). */
export const START = -18.6;

export interface Event {
  /** The loss happens between point `after` and point `after + 1`. */
  after: number;
  db: number;
  where: string;
}

/** Losses of a healthy route: drop cable, the PTO connector and its splice, the patch cord. */
export const NORMAL: Event[] = [
  { after: 0, db: 0.2, where: 'drop de 300 m e o conector da CTO' },
  { after: 1, db: 0.6, where: 'emenda e conector da caixa de terminação' },
  { after: 2, db: 0.5, where: 'cordão óptico e conector da ONU' },
];

export interface RouteFault {
  id: string;
  label: string;
  extra: Event;
  /** What the red-light pen shows, injected at the CTO end. */
  vfl: string;
  explanation: string;
}

export const ROUTE_FAULTS: RouteFault[] = [
  {
    id: 'grampo',
    label: 'Dobra apertada do drop no grampo da fachada',
    extra: { after: 0, db: 7.5, where: 'dobra no grampo' },
    vfl: 'Um ponto vermelho brilhante aparece no grampo da fachada, onde o cabo faz uma curva fechada.',
    explanation:
      'A perda aparece entre a CTO e a fachada, e a caneta mostra o ponto. Refaça a ancoragem com uma curva aberta (raio de alguns centímetros) e meça de novo.',
  },
  {
    id: 'emenda',
    label: 'Emenda mal feita dentro da caixa de terminação',
    extra: { after: 1, db: 6.2, where: 'emenda ruim na PTO' },
    vfl: 'Com a caixa de terminação aberta, a luz vermelha escapa forte na bandeja da emenda.',
    explanation:
      'A fachada está boa, mas a saída da caixa já chega fraca. Refaça a emenda (ou o conector de campo) e meça de novo.',
  },
  {
    id: 'cordao',
    label: 'Cordão óptico esmagado atrás do rack',
    extra: { after: 2, db: 9.8, where: 'cordão esmagado' },
    vfl: 'O cordão amarelo acende em vermelho atrás do rack, onde ficou preso pela porta.',
    explanation:
      'Tudo chega bem até a caixa de terminação; a perda está no cordão. Troque o cordão óptico, com o conector do mesmo tipo (APC, verde).',
  },
];

/** Meter reading (dBm) at point `i` (0 to 3) with `fault`. */
export function reading(i: number, fault?: RouteFault): number {
  const events = fault ? [...NORMAL, fault.extra] : NORMAL;
  return START - events.filter((e) => e.after < i).reduce((a, e) => a + e.db, 0);
}
