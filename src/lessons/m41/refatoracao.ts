/**
 * Lesson 41.9: a guided refactoring of a single-file firmware. Each step
 * changes the metrics; one extraction silently changes behaviour, and only
 * characterization tests written first catch it.
 */

export type Step =
  | 'testes'
  | 'hal-gpio'
  | 'driver-sensor'
  | 'interface-sensor'
  | 'maquina-de-estados'
  | 'config-placa';

export interface StepInfo {
  id: Step;
  label: string;
  does: string;
  needs?: Step;
}

export const STEPS: readonly StepInfo[] = [
  {
    id: 'testes',
    label: 'Testes de caracterização',
    does: 'Rodar a lógica no computador com entradas gravadas e guardar as saídas atuais como "o comportamento certo".',
  },
  {
    id: 'hal-gpio',
    label: 'Extrair a HAL de GPIO',
    does: 'Trocar os 23 acessos diretos a GPIOx->BSRR por gpio_escrever(pino, nivel).',
  },
  {
    id: 'driver-sensor',
    label: 'Extrair o driver do sensor',
    does: 'Mover a leitura, o CRC e a conversão do sensor para sht.c, com status.',
  },
  {
    id: 'interface-sensor',
    label: 'Sensor atrás de uma interface',
    does: 'A aplicação passa a receber um sensor_t *; main.c escolhe o real ou o simulado.',
    needs: 'driver-sensor',
  },
  {
    id: 'maquina-de-estados',
    label: 'Máquina de estados explícita',
    does: 'Trocar as 8 flags globais por um enum de estados e uma função por evento.',
  },
  {
    id: 'config-placa',
    label: 'Arquivo de placa',
    does: 'Mover pinos, periféricos e clock para bsp/placa_v2.c.',
    needs: 'hal-gpio',
  },
];

export interface Metrics {
  mainLines: number;
  globals: number;
  files: number;
  tests: number;
}

const DELTA: Record<Step, Partial<Metrics>> = {
  testes: { tests: 18 },
  'hal-gpio': { mainLines: -120, files: 2 },
  'driver-sensor': { mainLines: -260, globals: -6, files: 2, tests: 6 },
  'interface-sensor': { mainLines: -20, globals: -2, files: 2, tests: 4 },
  'maquina-de-estados': { mainLines: -480, globals: -8, files: 2, tests: 10 },
  'config-placa': { mainLines: -90, globals: -3, files: 2 },
};

export const START: Metrics = { mainLines: 1840, globals: 37, files: 1, tests: 0 };

export interface RunState {
  done: Step[];
  metrics: Metrics;
  log: string[];
  /** The rounding change in the sensor driver shipped unnoticed. */
  regression: boolean;
  caught: boolean;
}

export function initial(): RunState {
  return { done: [], metrics: { ...START }, log: [], regression: false, caught: false };
}

export function available(s: RunState, step: Step): boolean {
  if (s.done.includes(step)) return false;
  const info = STEPS.find((x) => x.id === step)!;
  return !info.needs || s.done.includes(info.needs);
}

export function apply(s: RunState, step: Step): RunState {
  if (!available(s, step)) return s;
  const m = { ...s.metrics };
  for (const [k, v] of Object.entries(DELTA[step]) as [keyof Metrics, number][]) m[k] += v;
  const log = [...s.log];
  let { regression, caught } = s;
  const info = STEPS.find((x) => x.id === step)!;
  log.push(`✓ ${info.label}`);
  if (step === 'driver-sensor') {
    if (s.done.includes('testes')) {
      caught = true;
      log.push(
        '  ✗ 2 testes de caracterização falharam: a conversão nova arredonda para baixo, a antiga para o mais próximo. Corrigido antes do commit.',
      );
    } else {
      regression = true;
      log.push('  (tudo parece funcionar na bancada)');
    }
  }
  if (step !== 'testes' && !s.done.includes('testes') && step !== 'driver-sensor')
    log.push('  sem testes: só a bancada diz se o comportamento mudou');
  return { done: [...s.done, step], metrics: m, log, regression, caught };
}

export function finished(s: RunState): boolean {
  return s.done.length === STEPS.length;
}

export function verdict(s: RunState): 'andamento' | 'sucesso' | 'regressao' {
  if (!finished(s)) return 'andamento';
  return s.regression ? 'regressao' : 'sucesso';
}
