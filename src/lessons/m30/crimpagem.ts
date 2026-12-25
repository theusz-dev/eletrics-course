/**
 * Lesson 30.3: crimping a network cable. Each end of the cable is the order
 * of the eight colored wires in the RJ45 plug, pin 1 to pin 8 (tab down,
 * contacts towards you). The tester follows each wire from one end to the
 * other; the switch also cares about the twisted pairs: 10/100 Mb/s use
 * pins 1-2 and 3-6, gigabit uses all four pairs (1-2, 3-6, 4-5 and 7-8).
 */

export type Wire = 'bl' | 'l' | 'bv' | 'v' | 'ba' | 'a' | 'bm' | 'm';
export type Pair = 'laranja' | 'verde' | 'azul' | 'marrom';

export const WIRES: Record<Wire, { label: string; pair: Pair; striped: boolean; color: string }> = {
  bl: { label: 'Branco-laranja', pair: 'laranja', striped: true, color: '#f08a24' },
  l: { label: 'Laranja', pair: 'laranja', striped: false, color: '#f08a24' },
  bv: { label: 'Branco-verde', pair: 'verde', striped: true, color: '#2e9e4f' },
  v: { label: 'Verde', pair: 'verde', striped: false, color: '#2e9e4f' },
  ba: { label: 'Branco-azul', pair: 'azul', striped: true, color: '#2f6fd6' },
  a: { label: 'Azul', pair: 'azul', striped: false, color: '#2f6fd6' },
  bm: { label: 'Branco-marrom', pair: 'marrom', striped: true, color: '#8a5a32' },
  m: { label: 'Marrom', pair: 'marrom', striped: false, color: '#8a5a32' },
};

export const T568B: Wire[] = ['bl', 'l', 'bv', 'a', 'ba', 'v', 'bm', 'm'];
export const T568A: Wire[] = ['bv', 'v', 'bl', 'a', 'ba', 'l', 'bm', 'm'];
/** The classic mistake: the colors in pairs, side by side. */
export const LADO_A_LADO: Wire[] = ['bl', 'l', 'bv', 'v', 'ba', 'a', 'bm', 'm'];

/** Pins (1 to 8) that must hold the two wires of one twisted pair. */
export const PIN_PAIRS: [number, number][] = [
  [1, 2],
  [3, 6],
  [4, 5],
  [7, 8],
];

export type Verdict =
  'direto' | 'cruzado' | 'trocado' | 'par-separado' | 'repetido' | 'aberto-dados' | 'aberto-giga';

export interface TestResult {
  /** For each pin at end 1 (index 0 = pin 1), the pin it reaches at end 2, or null. */
  map: (number | null)[];
  verdict: Verdict;
  /** What the switch shows. */
  speed: string;
  message: string;
}

const MESSAGES: Record<Verdict, string> = {
  direto:
    'Cabo direto e com os pares certos: o testador acende de 1 a 8 nas duas pontas e o switch liga em 1 Gb/s.',
  cruzado:
    'Cabo cruzado (crossover): T568A numa ponta e T568B na outra. Placas modernas com Auto MDI-X se acertam e funcionam, mas o padrão para ligar computador e roteador é o cabo direto.',
  trocado:
    'Fios trocados: algum pino chega no pino errado do outro lado. O testador acende fora de ordem e a rede não liga ou fica muito instável.',
  'par-separado':
    'Par separado: o testador de LEDs acende de 1 a 8, mas os pinos 3 e 6 não estão no mesmo par trançado. O ruído não se cancela: o link cai, negocia 100 Mb/s ou perde pacotes, pior quanto mais longo o cabo.',
  repetido: 'A mesma cor aparece em dois pinos de uma ponta: confira a ordem antes de crimpar.',
  'aberto-dados':
    'Um fio dos pares 1-2 ou 3-6 está aberto: sem esses pares não há link nenhum, nem em 100 Mb/s.',
  'aberto-giga':
    'Um fio dos pares 4-5 ou 7-8 está aberto. O link sobe, mas só em 100 Mb/s, que usa apenas os pinos 1, 2, 3 e 6. É o defeito clássico de "internet presa em 94 Mb/s".',
};

function pairOk(end: Wire[]): boolean {
  return PIN_PAIRS.every(([x, y]) => WIRES[end[x - 1]!].pair === WIRES[end[y - 1]!].pair);
}

/** Test a cable crimped with `end1` and `end2` and with the wires in `broken` cut in the middle. */
export function testCable(end1: Wire[], end2: Wire[], broken: Wire[] = []): TestResult {
  if (new Set(end1).size !== 8 || new Set(end2).size !== 8) {
    return {
      map: end1.map(() => null),
      verdict: 'repetido',
      speed: 'Sem link',
      message: MESSAGES.repetido,
    };
  }
  const map = end1.map((w) => (broken.includes(w) ? null : end2.indexOf(w) + 1));
  let verdict: Verdict;
  const open = end1.map((w, i) => (broken.includes(w) ? i + 1 : 0)).filter(Boolean);
  const straight = map.every((p, i) => p === null || p === i + 1);
  const crossMap = [3, 6, 1, 4, 5, 2, 7, 8];
  const crossed = map.every((p, i) => p === null || p === crossMap[i]);
  if (open.length && (straight || crossed)) {
    verdict = open.some((p) => [1, 2, 3, 6].includes(p)) ? 'aberto-dados' : 'aberto-giga';
  } else if (straight) {
    verdict = pairOk(end1) ? 'direto' : 'par-separado';
  } else if (crossed && pairOk(end1) && pairOk(end2)) {
    verdict = 'cruzado';
  } else {
    verdict = 'trocado';
  }
  const speed: Record<Verdict, string> = {
    direto: '1 Gb/s',
    cruzado: '1 Gb/s (Auto MDI-X)',
    trocado: 'Sem link',
    'par-separado': 'Instável: cai e volta, ou 100 Mb/s com erros',
    repetido: 'Sem link',
    'aberto-dados': 'Sem link',
    'aberto-giga': '100 Mb/s',
  };
  return { map, verdict, speed: speed[verdict], message: MESSAGES[verdict] };
}
