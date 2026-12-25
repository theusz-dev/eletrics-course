/**
 * The four robots of the workshop (26.9): the same line follower, tuned
 * (Kp 3, Kd 0,2, base 70 %), each with one planted fault, what the bench
 * measurements show for it and the right diagnosis.
 */
import type { Faults, Gains } from './seguidor';

export const WORKSHOP_GAINS: Gains = { kp: 3, kd: 0.2, ki: 0, base: 70 };

export type DiagnosisId = 'motor-invertido' | 'bateria' | 'sensor-morto' | 'barra-alta' | 'ganho';

export const DIAGNOSES: { id: DiagnosisId; label: string }[] = [
  { id: 'motor-invertido', label: 'Os fios de um motor estão invertidos' },
  { id: 'bateria', label: 'A bateria está fraca' },
  { id: 'sensor-morto', label: 'Um sensor da barra não enxerga (sujo, solto ou queimado)' },
  { id: 'barra-alta', label: 'A barra de sensores está alta demais' },
  { id: 'ganho', label: 'Os ganhos do PID estão errados' },
];

export interface Bench {
  battery: string;
  sensors: string;
  wheels: string;
}

export interface WorkshopRobot {
  id: string;
  label: string;
  faults: Faults;
  bench: Bench;
  answer: DiagnosisId;
  /** Why, shown after a right answer. */
  why: string;
}

const OK_SENSORS = 'Sobre o branco os cinco leem perto de 0 %; sobre a fita, perto de 100 %.';
const OK_WHEELS =
  'Com as rodas no ar e PWM de 50 % nas duas, as duas giram para a frente, na mesma velocidade.';
const OK_BATTERY =
  'Bateria de 2 células de lítio: 8,0 V com o robô parado e 7,7 V com os motores girando.';

export const ROBOTS: WorkshopRobot[] = [
  {
    id: 'a',
    label: 'Robô A',
    faults: { leftReversed: true },
    bench: {
      battery: OK_BATTERY,
      sensors: OK_SENSORS,
      wheels:
        'Com as rodas no ar e PWM de 50 % nas duas, a direita gira para a frente e a esquerda para trás.',
    },
    answer: 'motor-invertido',
    why: 'O robô gira em torno de si mesmo logo na largada, e o teste das rodas no ar mostra a esquerda girando ao contrário. Troque os dois fios desse motor no borne do driver (ou inverta o sinal no programa).',
  },
  {
    id: 'b',
    label: 'Robô B',
    faults: { battery: 0.6 },
    bench: {
      battery:
        'Bateria de 2 células de lítio: 6,4 V com o robô parado e 4,6 V com os motores girando.',
      sensors: OK_SENSORS,
      wheels: 'Com as rodas no ar e PWM de 50 % nas duas, as duas giram para a frente, devagar.',
    },
    answer: 'bateria',
    why: 'O robô segue a linha, mas a volta leva uns 20 s em vez de 12 s. Com carga, a tensão cai para 4,6 V: a mesma porcentagem de PWM dá muito menos velocidade. Recarregue antes de mexer nos ganhos, e nunca descarregue uma célula de lítio abaixo do limite da folha de dados.',
  },
  {
    id: 'c',
    label: 'Robô C',
    faults: { deadSensor: 3 },
    bench: {
      battery: OK_BATTERY,
      sensors:
        'Sobre o branco os cinco leem perto de 0 %. Sobre a fita, quatro leem perto de 100 % e o quarto sensor (da esquerda para a direita) continua em 2 %.',
      wheels: OK_WHEELS,
    },
    answer: 'sensor-morto',
    why: 'O robô completa a volta, mas balança muito mais que o normal, porque a média ponderada pula quando a linha passa pelo sensor que não enxerga. Limpe a janela, confira a solda e o fio desse canal e meça o LED infravermelho com a câmera do celular.',
  },
  {
    id: 'd',
    label: 'Robô D',
    faults: { contrast: 0.35 },
    bench: {
      battery: OK_BATTERY,
      sensors:
        'Sobre o branco os cinco leem uns 33 %; sobre a fita, uns 66 %. Todos passam do limiar de 30 % o tempo todo.',
      wheels: OK_WHEELS,
    },
    answer: 'barra-alta',
    why: 'Com pouco contraste, todos os sensores passam do limiar e o programa acha que a linha está sempre no centro: o robô segue reto e sai na primeira curva. Abaixe a barra para 2 a 5 mm do chão e calibre de novo.',
  },
];
