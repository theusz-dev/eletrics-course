/**
 * Lesson 38.10: a fan controller written straight on the registers. A
 * temperature sensor on the ADC sets the PWM duty, a tachometer on input
 * capture measures the speed, a button switches auto and full speed. Seven
 * builds carry one classic bug each; the student finds it from the bench.
 */

export const PWM_TARGET = 25_000;
export const RPM_MAX = 3_000;
export const PULSES_PER_REV = 2;

export type FanBug =
  | 'nenhum'
  | 'clock-do-timer'
  | 'frequencia'
  | 'tacometro'
  | 'amostragem'
  | 'debounce'
  | 'volatile'
  | 'polaridade';

export interface BenchInput {
  /** Real temperature at the sensor, °C. */
  temp: number;
  /** Button presses since reset. */
  presses: number;
  /** Seconds since reset. */
  time: number;
}

export interface BenchReading {
  measuredTemp: number;
  duty: number;
  pwmHz: number;
  realRpm: number;
  shownRpm: number;
  mode: 'automatico' | 'maximo';
  audible: boolean;
  log: string;
}

export function curve(temp: number): number {
  if (temp <= 25) return 0.2;
  if (temp >= 45) return 1;
  return 0.2 + (0.8 * (temp - 25)) / 20;
}

function fanRpm(duty: number, pwmHz: number): number {
  if (duty <= 0 || pwmHz <= 0) return 0;
  // Below ~30 % the fan stalls at its minimum; real fans spin ~30 % of max at 20 % duty.
  return Math.round(RPM_MAX * Math.max(0.3, duty));
}

export function bench(bug: FanBug, input: BenchInput): BenchReading {
  const measuredTemp = bug === 'amostragem' ? input.temp - 6 : input.temp;
  // A bouncing contact gives several edges per press (here 3, then 2, then 3...), and each one toggles.
  let toggles = input.presses;
  if (bug === 'debounce') {
    toggles = 0;
    for (let i = 0; i < input.presses; i++) toggles += i % 2 === 0 ? 3 : 2;
  }
  const mode = toggles % 2 === 1 ? 'maximo' : 'automatico';
  let duty = mode === 'maximo' ? 1 : curve(measuredTemp);
  if (bug === 'polaridade') duty = 1 - duty;
  let pwmHz = bug === 'frequencia' ? 250 : PWM_TARGET;
  if (bug === 'clock-do-timer') {
    duty = 0;
    pwmHz = 0;
  }
  const realRpm = fanRpm(duty, pwmHz);
  let shownRpm = realRpm;
  if (bug === 'tacometro') shownRpm = realRpm * PULSES_PER_REV;
  if (bug === 'volatile') shownRpm = input.time < 1 ? realRpm : fanRpm(curve(25), PWM_TARGET);
  const d = Math.round(duty * 100);
  const log = `T=${measuredTemp.toFixed(1).replace('.', ',')}C PWM=${d}% RPM=${shownRpm} MODO=${mode === 'maximo' ? 'MAX' : 'AUTO'}`;
  return {
    measuredTemp,
    duty,
    pwmHz,
    realRpm,
    shownRpm,
    mode,
    audible: pwmHz > 0 && pwmHz < 20_000,
    log,
  };
}

export interface FanCase {
  bug: Exclude<FanBug, 'nenhum'>;
  build: number;
  complaint: string;
  options: readonly string[];
  answer: number;
  explain: string;
}

export const CASES: readonly FanCase[] = [
  {
    bug: 'clock-do-timer',
    build: 1,
    complaint:
      'A ventoinha nunca gira, nem com o botão no máximo. O código que escreve no CCR roda: o depurador mostra o valor certo na variável.',
    options: [
      'O clock do timer não foi ligado no RCC, então os registradores dele ignoram as escritas',
      'A ventoinha está queimada',
      'O ADC está lendo 0 °C',
    ],
    answer: 0,
    explain:
      'Sem o bit do timer no RCC->APB1ENR, o periférico fica sem clock: escrever nos registradores dele não faz nada, e ler devolve 0. É o primeiro item a conferir quando "o periférico não responde".',
  },
  {
    bug: 'frequencia',
    build: 2,
    complaint:
      'Funciona, mas a ventoinha chia: um apito agudo que muda de volume com a velocidade.',
    options: [
      'O duty está invertido',
      'A frequência do PWM ficou em 250 Hz, dentro da faixa audível; o padrão de ventoinhas é 25 kHz',
      'O tacômetro conta pulsos demais',
    ],
    answer: 1,
    explain:
      'Um PSC cem vezes maior que o certo leva o PWM para 250 Hz. A bobina do motor vibra nessa frequência e você ouve. Meça com o osciloscópio: o período deve ser de 40 µs.',
  },
  {
    bug: 'tacometro',
    build: 3,
    complaint: 'A ventoinha é de 3.000 rpm, mas o firmware mostra 6.000 no máximo.',
    options: [
      'O timer de captura está com o clock dobrado pelo APB',
      'O sensor de temperatura está descalibrado',
      'A ventoinha dá 2 pulsos por volta e o firmware não divide por 2',
    ],
    answer: 2,
    explain:
      'Ventoinhas de PC dão 2 pulsos por volta no fio do tacômetro. O datasheet da ventoinha diz isso; o firmware tem de dividir.',
  },
  {
    bug: 'amostragem',
    build: 4,
    complaint:
      'A placa esquenta mais do que devia. Um termômetro ao lado marca uns 6 °C a mais do que o firmware mostra.',
    options: [
      'O sensor tem impedância alta e o tempo de amostragem do ADC está no mínimo: o capacitor interno não termina de carregar',
      'O PWM está em 250 Hz',
      'Falta volatile na variável da temperatura',
    ],
    answer: 0,
    explain:
      'Com 3 ciclos de amostragem e um sensor com saída de alta impedância, o capacitor de amostragem não carrega até a tensão do sensor, e a leitura sai baixa. Aumente o tempo de amostragem (aula 38.8) ou ponha um buffer.',
  },
  {
    bug: 'debounce',
    build: 5,
    complaint:
      'O botão de modo às vezes funciona e às vezes não. Apertar devagar ou rápido não muda nada.',
    options: [
      'A interrupção do botão tem prioridade baixa demais',
      'O contato do botão quica e gera várias bordas por toque; cada uma troca o modo',
      'O pino do botão está como saída',
    ],
    answer: 1,
    explain:
      'Um contato mecânico quica por alguns milissegundos e gera várias bordas. Com três bordas, o modo troca três vezes: às vezes termina trocado, às vezes não. Filtre ignorando bordas por uns 20 ms, ou leia o botão no timer.',
  },
  {
    bug: 'volatile',
    build: 6,
    complaint:
      'O rpm aparece certo no primeiro segundo e depois trava num valor. A ventoinha muda de velocidade, o número não. Na versão de depuração (-O0) não acontece.',
    options: [
      'A interrupção de captura parou',
      'O timer estourou',
      'A variável que a interrupção de captura atualiza não é volatile, e o laço principal leu uma vez só',
    ],
    answer: 2,
    explain:
      '"Só quebra com otimização" é a assinatura do volatile esquecido (aula 37.6). A ISR continua atualizando a RAM, mas o main usa a cópia que guardou num registrador.',
  },
  {
    bug: 'polaridade',
    build: 7,
    complaint: 'Com a placa fria a ventoinha gira rápido; quando esquenta, ela desacelera.',
    options: [
      'O sensor está ligado ao contrário',
      'O PWM está no modo invertido (ou o firmware escreve ARR menos o duty): a saída fica alta no tempo em que devia estar baixa',
      'O botão está preso no modo máximo',
    ],
    answer: 1,
    explain:
      'O timer tem dois modos de PWM (e um bit de polaridade). No modo trocado, um duty de 20 % vira 80 %. No osciloscópio, o tempo em nível alto diminui quando deveria aumentar.',
  },
];
