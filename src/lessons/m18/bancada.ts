/**
 * The unplugged appliance on the bench (lessons 18.2 to 18.5 and 18.10): a small
 * resistor network between named points, one hidden fault, and an ohmmeter.
 * The reading is the equivalent resistance between the two probes. The values
 * are those of the simulated circuits of the same lessons (./ferro.circuit.ts,
 * ./ventilador-de-mesa.circuit.ts and so on); a test compares them.
 */
export type ApplianceId = 'ferro' | 'ventilador' | 'liquidificador' | 'compressor';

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
  /** Where the drawing ends, when it is not at `b`; a wire goes on from there. */
  drawTo?: [number, number];
}

/** A check without the ohmmeter: "Girar o eixo com a mão". */
export interface BenchTest {
  id: string;
  label: string;
  /** What it shows when nothing is wrong there. */
  normal: string;
}

export interface BenchFault {
  id: string;
  /** Option in the list of culprits. */
  name: string;
  /** What the owner tells. */
  symptom: string;
  /** Resistances that change (part id → Ω). */
  ohms?: Record<string, number>;
  /** Results of the other tests that this fault changes (test id → text). */
  tests?: Record<string, string>;
  /** What to conclude and do. */
  cause: string;
}

export interface Appliance {
  id: ApplianceId;
  title: string;
  lead: string;
  points: BenchPoint[];
  parts: BenchPart[];
  tests?: BenchTest[];
  /** Bar that stands for the metal body, with its name. */
  body?: { from: [number, number]; to: [number, number]; name: string };
  faults: BenchFault[];
}

/** Resistance of the test leads, added to every reading (Ω). */
export const LEADS = 0.2;
/** Above this the meter shows OL (Ω). */
export const RANGE = 20e6;

const open = Infinity;

const SHAFT: BenchTest = {
  id: 'eixo',
  label: 'Girar o eixo com a mão',
  normal: 'Eixo girado com a mão: livre, dá várias voltas',
};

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
    body: { from: [196, 118], to: [310, 118], name: 'base de metal' },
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
        ohms: { isolacao: 3000 },
        cause:
          'A isolação da resistência falhou, e a base de metal ficou ligada ao circuito por 3 kΩ. Quem encosta na base leva choque. Não use nem remende: descarte a base ou o ferro.',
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
      {
        id: 'auxiliar',
        name: 'auxiliar',
        a: 'A',
        b: 'C',
        ohms: 35,
        draw: 'resistencia',
        drawTo: [345, 170],
      },
      { id: 'fio2', name: 'fio 2', a: 'C', b: 'P2', ohms: 0.1, draw: 'fio' },
    ],
    tests: [
      {
        id: 'capacitor',
        label: 'Medir o capacitor',
        normal: 'Capacitor (gravado 5 µF): 5 µF',
      },
      SHAFT,
    ],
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
        tests: { capacitor: 'Capacitor (gravado 5 µF): 1,5 µF' },
        cause:
          'O capacitor de 5 µF está com 1,5 µF. Troque por outro de 5 µF, para corrente alternada, com tensão igual ou maior que a gravada no velho.',
      },
      {
        id: 'bucha',
        name: 'Bucha seca ou travada',
        symptom: 'O motor zumbe e não parte. Às vezes pega com um empurrão.',
        tests: { eixo: 'Eixo girado com a mão: preso, para logo' },
        cause:
          'O circuito está perfeito: o problema é mecânico. Tire a hélice, limpe o eixo e as buchas e ponha poucas gotas de óleo fino de máquina.',
      },
    ],
  },
  liquidificador: {
    id: 'liquidificador',
    title: 'O liquidificador não funciona direito',
    lead: 'O liquidificador está fora da tomada e aberto, com a tecla 3 apertada. Meça a resistência entre dois pontos, olhe as escovas, gire o eixo e descubra o defeito.',
    points: [
      { id: 'P1', label: 'P1: pino 1 do plugue', at: [40, 50] },
      { id: 'P2', label: 'P2: pino 2 do plugue', at: [40, 170] },
      { id: 'S', label: 'S: saída da chave', at: [135, 50] },
      { id: 'F', label: 'F: depois do fusível térmico', at: [235, 50] },
      { id: 'E1', label: 'E1: escova 1', at: [345, 50] },
      { id: 'E2', label: 'E2: escova 2', at: [345, 170] },
    ],
    parts: [
      { id: 'chave', name: 'chave', a: 'P1', b: 'S', ohms: 0.1, draw: 'caixa' },
      { id: 'fusivel', name: 'fusível térmico', a: 'S', b: 'F', ohms: 0.05, draw: 'caixa' },
      { id: 'campo1', name: 'campo 1', a: 'F', b: 'E1', ohms: 2, draw: 'resistencia' },
      { id: 'induzido', name: 'induzido', a: 'E1', b: 'E2', ohms: 5, draw: 'resistencia' },
      { id: 'campo2', name: 'campo 2', a: 'E2', b: 'P2', ohms: 2, draw: 'resistencia' },
    ],
    tests: [
      {
        id: 'escovas',
        label: 'Olhar as escovas',
        normal: 'Escovas: 12 mm de carvão, mola firme, comutador limpo',
      },
      SHAFT,
    ],
    faults: [
      {
        id: 'escovas',
        name: 'Escovas gastas',
        symptom: 'Vinha faiscando e perdendo força. Agora só liga se alguém bate na base.',
        ohms: { induzido: open },
        tests: { escovas: 'Escovas: 2 mm de carvão, a mola não encosta mais; comutador escuro' },
        cause:
          'As escovas acabaram e não alcançam o comutador. Troque o par por outro da mesma medida e limpe o comutador com um pano e álcool isopropílico.',
      },
      {
        id: 'chave',
        name: 'Chave de velocidades',
        symptom: 'Funciona na velocidade 1, mas não na 3.',
        ohms: { chave: open },
        cause:
          'O contato da tecla 3 não fecha, quase sempre por líquido que escorreu do copo. Troque a chave e confira a vedação do copo.',
      },
      {
        id: 'fusivel',
        name: 'Fusível térmico aberto',
        symptom: 'Batia massa de pão, esquentou, cheirou forte e parou de vez.',
        ohms: { fusivel: open },
        cause:
          'O fusível térmico abriu por excesso de carga. Troque por outro da mesma temperatura e só bata o que o manual permite, com pausas.',
      },
      {
        id: 'campo',
        name: 'Enrolamento do campo aberto',
        symptom: 'Parou de repente, sem faísca antes. As escovas são novas.',
        ohms: { campo1: open },
        cause:
          'O fio do campo rompeu. Às vezes a quebra está na emenda com o fio de ligação e dá para refazer. Se está dentro da bobina, troca-se o motor.',
      },
      {
        id: 'mancal',
        name: 'Mancal travado',
        symptom: 'Ronca, esquenta e a lâmina não gira.',
        tests: { eixo: 'Eixo girado com a mão: preso, não dá meia volta' },
        cause:
          'O circuito está bom: o eixo é que está preso, por líquido seco no mancal ou no acoplamento. Limpe e lubrifique antes de ligar de novo.',
      },
    ],
  },
  compressor: {
    id: 'compressor',
    title: 'A geladeira não gela',
    lead: 'A geladeira está fora da tomada. O relé de partida e o protetor foram soltos dos pinos do compressor, e o termostato está pedindo frio. Descubra a peça com defeito.',
    points: [
      { id: 'P1', label: 'P1: pino 1 do plugue', at: [35, 50] },
      { id: 'P2', label: 'P2: pino 2 do plugue', at: [35, 170] },
      { id: 'T', label: 'T: saída do termostato', at: [130, 50] },
      { id: 'C', label: 'C: comum do compressor', at: [230, 50] },
      { id: 'S', label: 'S: enrolamento de partida', at: [350, 50] },
      { id: 'R', label: 'R: enrolamento de marcha', at: [230, 170] },
      { id: 'L1', label: 'L1: terminal 1 do relé', at: [95, 170] },
      { id: 'L2', label: 'L2: terminal 2 do relé', at: [180, 170] },
      { id: 'B', label: 'B: carcaça do compressor', at: [320, 125] },
    ],
    parts: [
      { id: 'termostato', name: 'termostato', a: 'P1', b: 'T', ohms: 0.1, draw: 'caixa' },
      { id: 'protetor', name: 'protetor', a: 'T', b: 'C', ohms: 0.05, draw: 'caixa' },
      { id: 'marcha', name: 'marcha', a: 'C', b: 'R', ohms: 15, draw: 'resistencia' },
      { id: 'partida', name: 'partida', a: 'C', b: 'S', ohms: 35, draw: 'resistencia' },
      { id: 'fio2', name: '', a: 'P2', b: 'L1', ohms: 0.1, draw: 'fio' },
      { id: 'rele', name: 'relé PTC', a: 'L1', b: 'L2', ohms: 15, draw: 'caixa' },
      { id: 'isolacao', name: '', a: 'R', b: 'B', ohms: open, draw: 'fio' },
    ],
    tests: [
      { id: 'sacudir', label: 'Sacudir o relé', normal: 'Relé sacudido: nenhum barulho' },
      {
        id: 'ouvir',
        label: 'Ouvir a tentativa de partida',
        normal: 'Com um relé bom emprestado, na tomada: o compressor parte',
      },
    ],
    body: { from: [272, 125], to: [385, 125], name: 'carcaça' },
    faults: [
      {
        id: 'rele',
        name: 'Relé de partida aberto',
        symptom:
          'A lâmpada acende. Atrás se ouve um zumbido, um clique, e tudo de novo minutos depois.',
        ohms: { rele: open },
        tests: { sacudir: 'Relé sacudido: chocalha, a pastilha está quebrada' },
        cause:
          'A pastilha do relé PTC quebrou e o enrolamento de partida não recebe corrente. É uma peça barata, de encaixe: troque por outra indicada para o mesmo compressor.',
      },
      {
        id: 'protetor',
        name: 'Protetor térmico aberto',
        symptom: 'A lâmpada acende, mas o compressor está mudo há horas, frio.',
        ohms: { protetor: open },
        cause:
          'Frio, o protetor deveria estar fechado. Troque por outro do mesmo modelo e confira se o compressor parte: um protetor não costuma falhar sozinho.',
      },
      {
        id: 'termostato',
        name: 'Termostato que não fecha',
        symptom: 'A lâmpada acende, o compressor nunca liga, em nenhuma posição do botão.',
        ohms: { termostato: open },
        cause:
          'Com a geladeira quente, o termostato deveria pedir frio. O contato não fecha: troque o termostato, sem dobrar nem furar o tubo fino do sensor.',
      },
      {
        id: 'marcha',
        name: 'Enrolamento de marcha aberto',
        symptom: 'O compressor tenta partir e desiste. O relé e o protetor são novos.',
        ohms: { marcha: open },
        tests: { ouvir: 'Com um relé bom emprestado, na tomada: não parte e o protetor abre' },
        cause:
          'O defeito está dentro do compressor, que é soldado e não abre. A troca exige recolher o gás, soldar e carregar de novo: é serviço de técnico em refrigeração.',
      },
      {
        id: 'fuga',
        name: 'Fuga para a carcaça',
        symptom: 'O DR desarma toda vez que o compressor tenta ligar.',
        ohms: { isolacao: 3000 },
        cause:
          'O enrolamento está encostando na carcaça por 3 kΩ. A geladeira pode dar choque: fica fora da tomada até um técnico trocar o compressor.',
      },
      {
        id: 'travado',
        name: 'Compressor travado',
        symptom: 'Zumbe por uns segundos, clica e para. O relé já foi trocado.',
        tests: { ouvir: 'Com um relé bom emprestado, na tomada: zumbe, não gira, o protetor abre' },
        cause:
          'Os enrolamentos estão bons, mas o pistão não se move. Não há conserto por fora: um técnico confirma e troca o compressor, se valer a pena.',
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
