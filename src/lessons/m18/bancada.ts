/**
 * The unplugged appliance on the bench (lessons 18.2 and 18.3): a small
 * resistor network between named points, one hidden fault, and an ohmmeter.
 * The reading is the equivalent resistance between the two probes. The values
 * are those of the simulated circuits of the same lessons (./ferro.circuit.ts
 * and ./ventilador-de-mesa.circuit.ts); a test compares them.
 */
export type ApplianceId = 'ferro' | 'ventilador';

export interface BenchPoint {
  id: string;
  label: string;
  /** In the drawing (viewBox 400 × 220). */
  at: [number, number];
}

export type PartDrawing = 'fio' | 'caixa' | 'resistencia' | 'capacitor';

export interface BenchPart {
  id: string;
  /** Short name in the drawing. */
  name: string;
  a: string;
  b: string;
  /** Healthy resistance (Ω); Infinity when an ohmmeter sees it open. */
  ohms: number;
  draw: PartDrawing;
}

export interface BenchFault {
  id: string;
  /** Option in the list of culprits. */
  name: string;
  /** What the owner tells. */
  symptom: string;
  /** Resistances that change (part id → Ω). */
  ohms?: Record<string, number>;
  /** Measured capacitance (µF), when the appliance has a capacitor. */
  capacitance?: number;
  /** The shaft does not turn freely by hand. */
  stuck?: boolean;
  /** What to conclude and do. */
  cause: string;
}

export interface Appliance {
  id: ApplianceId;
  title: string;
  lead: string;
  points: BenchPoint[];
  parts: BenchPart[];
  /** Rated capacitance (µF); enables the capacitance test. */
  capacitance?: number;
  /** Has a shaft to turn by hand. */
  shaft?: boolean;
  faults: BenchFault[];
}

/** Resistance of the test leads, added to every reading (Ω). */
export const LEADS = 0.2;
/** Above this the meter shows OL (Ω). */
export const RANGE = 20e6;

const open = Infinity;

export const APPLIANCES: Record<ApplianceId, Appliance> = {
  ferro: {
    id: 'ferro',
    title: 'O ferro não funciona direito',
    lead: 'O ferro está fora da tomada, frio e aberto, com o seletor em algodão. Meça a resistência entre dois pontos e descubra a peça com defeito.',
    points: [
      { id: 'P1', label: 'P1: pino 1 do plugue', at: [40, 50] },
      { id: 'P2', label: 'P2: pino 2 do plugue', at: [40, 170] },
      { id: 'T1', label: 'T1: entrada do termostato', at: [130, 50] },
      { id: 'T2', label: 'T2: saída do termostato', at: [230, 50] },
      { id: 'R1', label: 'R1: ponta 1 da resistência', at: [330, 50] },
      { id: 'R2', label: 'R2: ponta 2 da resistência', at: [330, 170] },
      { id: 'B', label: 'B: base de metal', at: [230, 118] },
    ],
    parts: [
      { id: 'fio1', name: 'fio 1', a: 'P1', b: 'T1', ohms: 0.1, draw: 'fio' },
      { id: 'termostato', name: 'termostato', a: 'T1', b: 'T2', ohms: 0.05, draw: 'caixa' },
      { id: 'fusivel', name: 'fusível térmico', a: 'T2', b: 'R1', ohms: 0.05, draw: 'caixa' },
      {
        id: 'resistencia',
        name: 'resistência',
        a: 'R1',
        b: 'R2',
        ohms: 13.44,
        draw: 'resistencia',
      },
      { id: 'fio2', name: 'fio 2', a: 'R2', b: 'P2', ohms: 0.1, draw: 'fio' },
      { id: 'isolacao', name: '', a: 'R2', b: 'B', ohms: open, draw: 'fio' },
    ],
    faults: [
      {
        id: 'cabo',
        name: 'Cabo rompido',
        symptom: 'O ferro não esquenta. Às vezes voltava quando alguém mexia no cabo.',
        ohms: { fio1: open },
        cause:
          'O fio 1 do cabo está rompido, quase sempre junto ao ferro, onde ele dobra. Troque o cabo inteiro por outro da mesma bitola, com isolação para ferro; não emende.',
      },
      {
        id: 'termostato',
        name: 'Termostato que não fecha',
        symptom: 'O ferro não esquenta em nenhuma posição do seletor.',
        ohms: { termostato: open },
        cause:
          'Frio e com o seletor em algodão, o termostato deveria estar fechado, com quase 0 Ω. O contato está queimado ou a lâmina, deformada: troque o termostato.',
      },
      {
        id: 'fusivel',
        name: 'Fusível térmico aberto',
        symptom: 'O ferro esquentou demais, queimou uma camisa e nunca mais ligou.',
        ohms: { fusivel: open },
        cause:
          'O fusível térmico abriu e não volta. Troque por outro da mesma temperatura e corrente, mas ache antes a causa: aqui, o relato aponta para um termostato que colou.',
      },
      {
        id: 'resistencia',
        name: 'Resistência aberta',
        symptom: 'O ferro não esquenta. A lâmpada-piloto acende.',
        ohms: { resistencia: open },
        cause:
          'A resistência está rompida por dentro. Num ferro ela é fundida na base, então a troca é da base inteira, e muitas vezes um ferro novo sai mais barato.',
      },
      {
        id: 'fuga',
        name: 'Fuga para a base de metal',
        symptom: 'O ferro esquenta, mas o DR desarma quando ele entra na tomada.',
        ohms: { isolacao: 18000 },
        cause:
          'A isolação da resistência falhou, e a base de metal ficou ligada ao circuito por 18 kΩ. Quem encosta na base leva choque. Não use nem remende: descarte a base ou o ferro.',
      },
    ],
  },
  ventilador: {
    id: 'ventilador',
    title: 'O ventilador não funciona direito',
    lead: 'O ventilador está fora da tomada e aberto, com a tecla 3 apertada e o capacitor já descarregado. Meça, teste o eixo e descubra o defeito.',
    points: [
      { id: 'P1', label: 'P1: pino 1 do plugue', at: [40, 50] },
      { id: 'P2', label: 'P2: pino 2 do plugue', at: [40, 170] },
      { id: 'S', label: 'S: saída da chave de velocidades', at: [135, 50] },
      { id: 'F', label: 'F: depois do fusível térmico', at: [235, 50] },
      { id: 'A', label: 'A: capacitor com o enrolamento auxiliar', at: [345, 50] },
      { id: 'C', label: 'C: comum dos enrolamentos', at: [235, 170] },
    ],
    parts: [
      { id: 'chave', name: 'chave', a: 'P1', b: 'S', ohms: 0.2, draw: 'caixa' },
      { id: 'fusivel', name: 'fusível térmico', a: 'S', b: 'F', ohms: 0.05, draw: 'caixa' },
      { id: 'principal', name: 'principal', a: 'F', b: 'C', ohms: 35, draw: 'resistencia' },
      { id: 'capacitor', name: 'capacitor', a: 'F', b: 'A', ohms: open, draw: 'capacitor' },
      { id: 'auxiliar', name: 'auxiliar', a: 'A', b: 'C', ohms: 35, draw: 'resistencia' },
      { id: 'fio2', name: 'fio 2', a: 'C', b: 'P2', ohms: 0.1, draw: 'fio' },
    ],
    capacitance: 5,
    shaft: true,
    faults: [
      {
        id: 'chave',
        name: 'Chave de velocidades',
        symptom: 'O ventilador só funciona na velocidade 1. Na 3, fica mudo.',
        ohms: { chave: open },
        cause:
          'O contato da tecla 3 não fecha. Limpe com limpa-contatos ou troque a chave por outra igual, anotando a posição de cada fio.',
      },
      {
        id: 'fusivel',
        name: 'Fusível térmico aberto',
        symptom: 'O ventilador ficou parado e ligado por um bom tempo e agora está mudo.',
        ohms: { fusivel: open },
        cause:
          'O fusível térmico abriu porque o motor ficou energizado sem girar. Trocar só ele não resolve: ache por que o motor parou, em geral a bucha ou o capacitor.',
      },
      {
        id: 'principal',
        name: 'Enrolamento principal aberto',
        symptom: 'O motor esquentou, cheirou a verniz queimado e parou.',
        ohms: { principal: open },
        cause:
          'O enrolamento principal rompeu. Rebobinar custa mais que um ventilador comum: troque o motor, se achar um igual, ou o aparelho.',
      },
      {
        id: 'auxiliar',
        name: 'Enrolamento auxiliar aberto',
        symptom: 'O motor zumbe e não parte. Trocaram o capacitor e não adiantou.',
        ohms: { auxiliar: open },
        cause:
          'Sem o enrolamento auxiliar não há campo girante, e o sintoma é igual ao do capacitor ruim. Medir os dois enrolamentos evita comprar um capacitor à toa.',
      },
      {
        id: 'capacitor',
        name: 'Capacitor fraco',
        symptom: 'Na velocidade 3 parece normal. Na 1, quase não gira.',
        capacitance: 1.5,
        cause:
          'O capacitor de 5 µF está com 1,5 µF. Troque por outro de 5 µF, para corrente alternada, com tensão igual ou maior que a gravada no velho.',
      },
      {
        id: 'bucha',
        name: 'Bucha seca ou travada',
        symptom: 'O motor zumbe e não parte. Às vezes pega com um empurrão.',
        stuck: true,
        cause:
          'O circuito está perfeito: o problema é mecânico. Tire a hélice, limpe o eixo e as buchas e ponha poucas gotas de óleo fino de máquina.',
      },
    ],
  },
};

const conductance = (ohms: number) => (Number.isFinite(ohms) ? 1 / ohms : 0);

/** What the ohmmeter shows between two points (Ω); Infinity is "OL". */
export function measure(appliance: Appliance, fault: BenchFault, a: string, b: string): number {
  if (a === b) return LEADS;
  const parts = appliance.parts.map((p) => ({
    ...p,
    g: conductance(fault.ohms?.[p.id] ?? p.ohms),
  }));
  // Points joined to `a`; anything outside would make the system singular.
  const reached = new Set([a]);
  for (let grew = true; grew;) {
    grew = false;
    for (const p of parts)
      if (p.g > 0 && reached.has(p.a) !== reached.has(p.b)) {
        reached.add(p.a).add(p.b);
        grew = true;
      }
  }
  if (!reached.has(b)) return Infinity;

  // Nodal analysis: 1 A into `a`, out of `b` (the reference).
  const nodes = [...reached].filter((n) => n !== b);
  const n = nodes.length;
  const m = nodes.map((node) => [...nodes.map(() => 0), node === a ? 1 : 0]);
  for (const p of parts) {
    if (p.g === 0) continue;
    const i = nodes.indexOf(p.a);
    const j = nodes.indexOf(p.b);
    if (i >= 0) m[i]![i]! += p.g;
    if (j >= 0) m[j]![j]! += p.g;
    if (i >= 0 && j >= 0) {
      m[i]![j]! -= p.g;
      m[j]![i]! -= p.g;
    }
  }
  // The matrix is symmetric and positive definite: no pivoting needed.
  for (let k = 0; k < n; k++)
    for (let i = 0; i < n; i++) {
      if (i === k) continue;
      const f = m[i]![k]! / m[k]![k]!;
      if (f !== 0) for (let j = k; j <= n; j++) m[i]![j]! -= f * m[k]![j]!;
    }
  const i = nodes.indexOf(a);
  const ohms = m[i]![n]! / m[i]![i]! + LEADS;
  return ohms > RANGE ? Infinity : ohms;
}

/** Meter-style reading: "13,8 Ω", "18,0 kΩ", "OL". */
export function reading(ohms: number): string {
  if (!Number.isFinite(ohms)) return 'OL';
  const [v, unit] =
    ohms >= 1e6 ? [ohms / 1e6, 'MΩ'] : ohms >= 1e3 ? [ohms / 1e3, 'kΩ'] : [ohms, 'Ω'];
  return `${v.toFixed(v < 100 ? 1 : 0).replace('.', ',')} ${unit}`;
}

/** The next fault, in a fixed order that visits all of them. */
export function pickFault(appliance: Appliance, turn: number): BenchFault {
  const list = appliance.faults;
  // Steps of n − 1 walk the whole list without repeating a neighbour.
  return list[(2 + turn * (list.length - 1)) % list.length]!;
}
