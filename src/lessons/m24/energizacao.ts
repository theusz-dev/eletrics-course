/**
 * Lesson 24.7: first power-up of a freshly soldered board that may hide one
 * fault. The readings are the ones a multimeter and a current-limited supply
 * would show for the relay module.
 */
export type Fault = 'nenhum' | 'ponte-c1' | 'q1-curto' | 'd1-invertido';
export type Step = 'visual' | 'resistencia' | 'ligar' | 'sinal';

export const FAULTS: Record<Fault, { label: string; fix: string }> = {
  nenhum: {
    label: 'Nada: a placa está boa',
    fix: 'Placa aprovada. Anote as medidas para comparar no futuro.',
  },
  'ponte-c1': {
    label: 'Ponte de solda entre os terminais de C1',
    fix: 'Desligue, remova a ponte com malha dessoldadora e repita a medida de resistência.',
  },
  'q1-curto': {
    label: 'Q1 em curto entre coletor e emissor',
    fix: 'O relé liga sem sinal. Desligue, troque o transistor e confira se ele não foi aquecido demais.',
  },
  'd1-invertido': {
    label: 'D1 soldado ao contrário',
    fix: 'Desligue, inverta o diodo (a faixa vai para o VCC) e teste Q1, que pode ter sido forçado.',
  },
};

export const STEPS: Record<Step, string> = {
  visual: '1. Inspeção visual com lupa',
  resistencia: '2. Resistência entre VCC e GND (desligado)',
  ligar: '3. Ligar em 5 V com limite de 100 mA, sem sinal',
  sinal: '4. Aplicar o sinal em SIN',
};

const GOOD: Record<Step, string> = {
  visual: 'Juntas lisas, sem pontes à vista. Peças no lugar.',
  resistencia: 'O valor sobe enquanto C1 carrega e passa de 100 kΩ.',
  ligar: 'A fonte marca 5,00 V e praticamente 0 mA. O relé fica solto.',
  sinal: 'O relé estala, o LED acende e a fonte marca cerca de 71 mA.',
};

const BAD: Record<Exclude<Fault, 'nenhum'>, Partial<Record<Step, string>>> = {
  'ponte-c1': {
    visual: 'Há um brilho de solda suspeito entre os dois terminais de C1.',
    resistencia: '0,4 Ω: o multímetro apita. É um curto.',
    ligar: 'A fonte entra em limite de corrente: 100 mA com 0,04 V.',
    sinal: 'Nada muda: a placa continua em curto.',
  },
  'q1-curto': {
    resistencia: 'Para em 70 Ω: é a resistência da bobina até o terra.',
    ligar: 'O relé estala assim que a fonte liga: 71 mA sem nenhum sinal.',
    sinal: 'O LED acende, mas o relé já estava ligado.',
  },
  'd1-invertido': {
    visual: 'A faixa de D1 está do lado oposto ao desenho da serigrafia.',
    sinal: 'O LED acende, o relé não estala e a fonte entra em limite: 100 mA com 0,9 V.',
  },
};

export const reading = (fault: Fault, step: Step): string =>
  (fault === 'nenhum' ? undefined : BAD[fault][step]) ?? GOOD[step];

/** Powering a shorted board is only safe because of the current limit. */
export const shouldNotPower = (fault: Fault, done: ReadonlySet<Step>) =>
  fault === 'ponte-c1' && done.has('resistencia');

export const FAULT_IDS = Object.keys(FAULTS) as Fault[];
