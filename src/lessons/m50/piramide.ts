/**
 * Lesson 50.1: where a device's firmware sits in the automation pyramid, and
 * why the worst case matters more than the average (determinism). Device data
 * are typical values, not specifications. Pure, tested.
 */

export const NIVEIS = [
  { id: 4, nome: 'Gestão da empresa', exemplo: 'ERP: pedidos, estoque, custos' },
  { id: 3, nome: 'Gestão da produção', exemplo: 'MES: ordens, rastreabilidade, OEE' },
  { id: 2, nome: 'Supervisão', exemplo: 'SCADA e IHM: telas, alarmes, histórico' },
  { id: 1, nome: 'Controle', exemplo: 'CLP, controlador de robô, CNC' },
  { id: 0, nome: 'Campo', exemplo: 'Sensores, atuadores, inversores, remotas' },
] as const;

export interface Dispositivo {
  id: string;
  nome: string;
  niveis: number[];
  redes: string[];
  /** How often the network exchanges its data, typical. */
  ciclo: string;
  firmware: string[];
  exige: string[];
}

export const DISPOSITIVOS: Dispositivo[] = [
  {
    id: 'transmissor',
    nome: 'Transmissor de temperatura',
    niveis: [0],
    redes: ['4 a 20 mA com HART', 'Modbus RTU', 'IO-Link'],
    ciclo: '100 ms a 1 s',
    firmware: [
      'Ler o sensor e linearizar',
      'Filtrar e aplicar a calibração',
      'Detectar sensor aberto ou em curto',
      'Responder à rede',
    ],
    exige: [
      'Medida certa e estável por anos',
      'Diagnóstico que diga o que falhou',
      'Configuração que não se perde quando a energia cai',
    ],
  },
  {
    id: 'inversor',
    nome: 'Inversor de frequência',
    niveis: [0, 1],
    redes: ['Modbus RTU', 'PROFINET', 'EtherNet/IP', 'EtherCAT'],
    ciclo: '1 a 10 ms',
    firmware: [
      'Controle do motor a cada dezenas de microssegundos',
      'Proteções (sobrecorrente, temperatura)',
      'Receber velocidade e mandar corrente pela rede',
    ],
    exige: [
      'Resposta a tempo, sempre',
      'Parar de forma segura se a rede cair',
      'Arquivo de descrição para o CLP (GSDML, EDS, ESI)',
    ],
  },
  {
    id: 'remota',
    nome: 'Remota de entradas e saídas',
    niveis: [0],
    redes: ['EtherCAT', 'PROFINET', 'Modbus TCP'],
    ciclo: '0,1 a 10 ms',
    firmware: [
      'Ler entradas e escrever saídas no ciclo da rede',
      'Estado seguro das saídas quando a comunicação falha',
    ],
    exige: [
      'Ciclo fixo, sem atrasos variáveis',
      'Saídas em estado conhecido numa falha',
      'Troca a quente sem reconfigurar',
    ],
  },
  {
    id: 'servo',
    nome: 'Servoacionamento',
    niveis: [0, 1],
    redes: ['EtherCAT com relógios distribuídos', 'PROFINET IRT'],
    ciclo: '125 µs a 1 ms',
    firmware: [
      'Malhas de corrente, velocidade e posição',
      'Sincronizar com os outros eixos a menos de 1 µs',
    ],
    exige: [
      'Determinismo de microssegundos',
      'Perfil padrão (CiA 402) para o CLP comandar qualquer marca',
    ],
  },
  {
    id: 'gateway',
    nome: 'Gateway de IoT industrial',
    niveis: [1, 2, 3],
    redes: ['Modbus RTU e TCP de um lado', 'MQTT ou OPC UA do outro'],
    ciclo: '1 s a 1 min',
    firmware: [
      'Varrer os aparelhos',
      'Guardar dados quando a internet cai',
      'Publicar com segurança (TLS)',
    ],
    exige: [
      'Não perder dados',
      'Atualização remota sem ir à fábrica',
      'Segurança: a rede da fábrica não pode ficar exposta',
    ],
  },
  {
    id: 'medidor',
    nome: 'Medidor de energia do quadro',
    niveis: [0, 2],
    redes: ['Modbus RTU', 'Modbus TCP'],
    ciclo: '1 s',
    firmware: [
      'Amostrar tensão e corrente',
      'Calcular potência, energia e harmônicos',
      'Guardar a energia acumulada sem perder nenhum kWh',
    ],
    exige: [
      'Precisão de medidor (classe)',
      'Energia acumulada que sobrevive a qualquer queda',
      'Mapa de registradores estável entre versões',
    ],
  },
];

// --- Determinism ------------------------------------------------------------------

export type Arquitetura = 'laco' | 'eventos';

/** Deterministic pseudo-random numbers (same on server and client). */
function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Flash write the "laço" firmware does now and then, blocking, ms. */
export const GRAVACAO_FLASH_MS = 40;

/**
 * Response time of `n` requests, ms. `laco`: answered in the main loop, which
 * takes 0 to 10 ms and, in 2 % of the passes, also writes a log to flash.
 * `eventos`: the frame is handled as soon as it ends (timer interrupt and a
 * state machine), and the flash write is split into short steps.
 */
export function temposDeResposta(a: Arquitetura, n = 1000, seed = 50): number[] {
  const r = lcg(seed);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    if (a === 'laco') {
      let t = 1 + r() * 10;
      if (r() < 0.02) t += GRAVACAO_FLASH_MS;
      out.push(t);
    } else {
      out.push(1 + r() * 0.3);
    }
  }
  return out;
}

export function estatisticas(ts: readonly number[], prazo: number) {
  const media = ts.reduce((a, b) => a + b, 0) / ts.length;
  const pior = Math.max(...ts);
  const melhor = Math.min(...ts);
  const atrasados = ts.filter((t) => t > prazo).length;
  return { media, pior, melhor, atrasados, jitter: pior - melhor };
}

/** Histogram with `faixas` bins of `largura` ms; the last bin holds everything above. */
export function histograma(ts: readonly number[], largura = 5, faixas = 12): number[] {
  const h = Array(faixas).fill(0) as number[];
  for (const t of ts) h[Math.min(faixas - 1, Math.floor(t / largura))]++;
  return h;
}
