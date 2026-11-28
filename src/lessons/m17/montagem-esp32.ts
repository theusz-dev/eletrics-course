/**
 * Lesson 17.7: wire the DIY smart lamp, one wire at a time. Each wire has a
 * fixed start and the student picks where it ends; each choice has an
 * outcome. Switching the breaker on shows the worst outcome of the set:
 * a short beats a burned board, which beats a shock risk, which beats a
 * lamp that does not work. Unit-tested in ./montagem-esp32.test.ts.
 */
export type Outcome = 'ok' | 'nao-funciona' | 'choque' | 'queima' | 'curto';

export interface WireChoice {
  id: string;
  label: string;
  outcome: Outcome;
  /** What happens with this choice, shown after the test. */
  why: string;
}

export interface WireStep {
  id: string;
  /** Where the wire starts. */
  from: string;
  /** The low-voltage side (5 V or 3,3 V) or the mains side. */
  side: 'rede' | 'baixa';
  choices: WireChoice[];
}

export const STEPS: WireStep[] = [
  {
    id: 'fase',
    from: 'Fase da rede',
    side: 'rede',
    choices: [
      {
        id: 'com',
        label: 'Comum (COM) do relé',
        outcome: 'ok',
        why: 'O relé corta a fase: com a lâmpada apagada, o soquete fica sem tensão.',
      },
      {
        id: 'rosca',
        label: 'Rosca do soquete',
        outcome: 'choque',
        why: 'A rosca, que a mão encosta ao trocar a lâmpada, fica na fase o tempo todo.',
      },
    ],
  },
  {
    id: 'na',
    from: 'Contato NA do relé',
    side: 'rede',
    choices: [
      {
        id: 'centro',
        label: 'Contato central do soquete',
        outcome: 'ok',
        why: 'Quando o relé fecha, a fase chega à lâmpada pelo contato central.',
      },
      {
        id: 'neutro',
        label: 'Neutro da rede',
        outcome: 'curto',
        why: 'Quando o relé fecha, a fase vai direto ao neutro: curto, e o disjuntor desarma.',
      },
      {
        id: 'nf',
        label: 'Deixar livre e usar o NF',
        outcome: 'nao-funciona',
        why: 'No NF, a lâmpada fica acesa com o relé desligado e apaga com ele ligado: o programa fica ao contrário, e a luz acende sozinha se a placa travar.',
      },
    ],
  },
  {
    id: 'neutro',
    from: 'Neutro da rede',
    side: 'rede',
    choices: [
      {
        id: 'rosca',
        label: 'Rosca do soquete (e entrada N da fonte)',
        outcome: 'ok',
        why: 'O neutro vai direto à lâmpada e à fonte, sem passar pelo relé.',
      },
      {
        id: 'com',
        label: 'Comum (COM) do relé',
        outcome: 'curto',
        why: 'Com a fase também no comum, fase e neutro se encontram no relé: curto.',
      },
    ],
  },
  {
    id: 'fonte',
    from: 'Entrada L da fonte de 5 V',
    side: 'rede',
    choices: [
      {
        id: 'fase',
        label: 'Fase da rede, antes do relé',
        outcome: 'ok',
        why: 'A fonte fica sempre ligada, e a placa continua no Wi-Fi com a lâmpada apagada.',
      },
      {
        id: 'saida',
        label: 'Saída do relé (NA)',
        outcome: 'nao-funciona',
        why: 'A fonte só recebe energia com o relé fechado. Com o relé aberto, a placa desliga e nunca mais consegue ligá-lo.',
      },
    ],
  },
  {
    id: 'cinco',
    from: 'Saída +5 V da fonte',
    side: 'baixa',
    choices: [
      {
        id: 'vin',
        label: 'VIN da ESP32 e VCC do relé',
        outcome: 'ok',
        why: 'O regulador da placa faz os 3,3 V do chip a partir dos 5 V; o relé de 5 V recebe os 5 V.',
      },
      {
        id: '3v3',
        label: 'Pino 3V3 da ESP32',
        outcome: 'queima',
        why: 'O pino 3V3 é a saída do regulador: 5 V ali passam direto para o chip, que só aguenta uns 3,6 V.',
      },
    ],
  },
  {
    id: 'in',
    from: 'Entrada IN do módulo relé',
    side: 'baixa',
    choices: [
      {
        id: 'gpio',
        label: 'GPIO 23 da ESP32',
        outcome: 'ok',
        why: 'O pino comanda o transistor do módulo, que liga a bobina do relé.',
      },
      {
        id: 'cinco',
        label: '+5 V da fonte',
        outcome: 'nao-funciona',
        why: 'O relé fica ligado o tempo todo, e a ESP32 não comanda nada.',
      },
    ],
  },
  {
    id: 'gnd',
    from: 'GND da fonte',
    side: 'baixa',
    choices: [
      {
        id: 'gnd',
        label: 'GND da ESP32 e do relé',
        outcome: 'ok',
        why: 'Todos os circuitos de baixa tensão precisam do mesmo GND como referência.',
      },
      {
        id: 'neutro',
        label: 'Neutro da rede',
        outcome: 'choque',
        why: 'Liga a baixa tensão à rede: a isolação da fonte deixa de proteger, e o USB e os pinos podem ficar com tensão perigosa num defeito.',
      },
    ],
  },
  {
    id: 'interruptor',
    from: 'Interruptor da parede',
    side: 'baixa',
    choices: [
      {
        id: 'gpio',
        label: 'Entre o GPIO 4 (com pull-up) e o GND',
        outcome: 'ok',
        why: 'O interruptor vira um sensor: cada mudança dele inverte a lâmpada, pelo programa.',
      },
      {
        id: 'fase',
        label: 'Em série com a fase, antes de tudo',
        outcome: 'nao-funciona',
        why: 'Desligado, ele corta a fonte também: a placa desliga e o aplicativo não acende mais a luz.',
      },
    ],
  },
];

export const SEVERITY: Outcome[] = ['ok', 'nao-funciona', 'choque', 'queima', 'curto'];

export type Picks = Partial<Record<string, string>>;

export function outcomeOf(step: WireStep, pick: string | undefined): Outcome | undefined {
  return step.choices.find((c) => c.id === pick)?.outcome;
}

/** The worst outcome of a complete set of picks, or undefined if incomplete. */
export function test(picks: Picks): Outcome | undefined {
  let worst: Outcome = 'ok';
  for (const step of STEPS) {
    const o = outcomeOf(step, picks[step.id]);
    if (!o) return undefined;
    if (SEVERITY.indexOf(o) > SEVERITY.indexOf(worst)) worst = o;
  }
  return worst;
}

/** The right picks, for the "show the answer" button and the tests. */
export const ANSWER: Picks = Object.fromEntries(
  STEPS.map((s) => [s.id, s.choices.find((c) => c.outcome === 'ok')!.id]),
);
