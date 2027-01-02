/**
 * Lesson 40.7: five logic analyzer captures, each with one defect to find.
 */
import {
  hex2,
  resample,
  spiSamples,
  uartDecode,
  uartSamples,
  type Annotation,
  type Capture,
} from '../embarcados/logica';
import { i2cCapture } from './i2c';
import { FLASH_ID, readIdCapture } from './spi';
import { spiDecode } from '../embarcados/logica';

export interface CaptureCase {
  id: string;
  title: string;
  context: string;
  capture: Capture;
  options: readonly string[];
  answer: number;
  explain: string;
}

function uartCase(spbTx: number, spbDecoder: number, analyzerEvery = 1, phase = 0): Capture {
  let s = uartSamples([0x4f, 0x4b, 0x0d, 0x0a], { spb: spbTx, gap: 6 });
  if (analyzerEvery > 1) s = resample(s, analyzerEvery, phase);
  const d = uartDecode(s, spbDecoder);
  return {
    traces: [{ name: 'TX', samples: s }],
    annotations: d.annotations,
    dt: 1 / (115_200 * 8),
  };
}

function spiAnnotations(
  cs: number[],
  sck: number[],
  miso: number[],
  mode: 0 | 1 | 2 | 3,
): Annotation[] {
  const bytes = spiDecode(cs as never, sck as never, miso as never, mode);
  // Place one label per byte over the MISO row, spread along the active part of CS.
  const first = cs.indexOf(0);
  const last = cs.lastIndexOf(0);
  const w = (last - first) / Math.max(1, bytes.length);
  return bytes.map((b, i) => ({
    channel: 3,
    start: Math.round(first + i * w),
    end: Math.round(first + (i + 1) * w),
    label: hex2(b),
    kind: 'dado' as const,
  }));
}

function csGlitchCapture(): Capture {
  const a = spiSamples([0x9f], [0xff], 0);
  const b = spiSamples([0, 0, 0], [0xff, 0xff, 0xff], 0);
  const join = <T>(x: T[], y: T[]) => [...x, ...y];
  const cs = join(a.cs, b.cs);
  const sck = join(a.sck, b.sck);
  const mosi = join(a.mosi, b.mosi);
  const miso = join(a.miso, b.miso);
  return {
    traces: [
      { name: 'CS', samples: cs },
      { name: 'SCK', samples: sck },
      { name: 'MOSI', samples: mosi },
      { name: 'MISO', samples: miso },
    ],
    annotations: spiAnnotations(cs, sck, miso, 0),
    dt: 1 / 8e6 / 6,
  };
}

function spiWrongMode(): Capture {
  const c = readIdCapture(0, 1).capture;
  const [cs, sck, , miso] = c.traces.map((t) => t.samples);
  return { ...c, annotations: spiAnnotations(cs!, sck!, miso!, 1) };
}

export const CASES: readonly CaptureCase[] = [
  {
    id: 'baud',
    title: 'Captura 1: a placa devia dizer "OK"',
    context:
      'O decodificador do analisador está em 115.200 bit/s, 8N1, como o manual do produto diz. O terminal do computador mostra lixo.',
    capture: uartCase(16, 8),
    options: [
      'A placa está transmitindo na metade da taxa: cada bit dura o dobro do esperado',
      'O fio TX está invertido',
      'Falta o bit de paridade',
    ],
    answer: 0,
    explain:
      'Meça a largura do bit mais estreito com os cursores: 17,4 µs em vez de 8,7 µs, ou seja, 57.600 bit/s. Um clock do periférico errado (o APB com outro divisor) dá exatamente esse sintoma.',
  },
  {
    id: 'nack',
    title: 'Captura 2: o sensor não responde',
    context:
      'O datasheet do sensor diz "endereço 0x88 para escrita". O firmware passa 0x88 para a função de I2C.',
    capture: i2cCapture('deslocado'),
    options: [
      'O pull-up está grande demais',
      'O firmware usou o endereço de 8 bits onde a função espera o de 7 bits; no fio saiu 0x08',
      'O sensor está queimado',
    ],
    answer: 1,
    explain:
      'O endereço de 7 bits do sensor é 0x44; 0x88 é ele já deslocado, com o bit de escrita. A função deslocou de novo e o bit mais alto caiu fora. O decodificador mostra 0x08 e NACK: ninguém tem esse endereço.',
  },
  {
    id: 'modo',
    title: 'Captura 3: o ID da flash vem errado',
    context: `A memória devia responder ${FLASH_ID.map(hex2).join(' ')} ao comando 0x9F. O firmware lê outra coisa e desiste.`,
    capture: spiWrongMode(),
    options: [
      'A memória é de outro fabricante',
      'O controlador está amostrando na borda errada (modo SPI diferente do da memória)',
      'O CS está subindo no meio',
    ],
    answer: 1,
    explain:
      'A memória trabalha no modo 0 (amostra na subida). O controlador está no modo 1 e lê na descida, meio bit depois, quando o dado já mudou. Os bytes saem deslocados de um bit.',
  },
  {
    id: 'cs',
    title: 'Captura 4: a memória não responde nada',
    context: 'O firmware manda o comando 0x9F e lê 3 bytes, mas recebe 0xFF nos três.',
    capture: csGlitchCapture(),
    options: [
      'O MISO está desligado',
      'O firmware solta o CS entre o comando e a leitura, e a memória abandona o comando',
      'A memória está em modo de baixo consumo',
    ],
    answer: 1,
    explain:
      'Veja o CS subir entre o primeiro byte e os seguintes. Para uma memória SPI, CS alto encerra o comando. Acontece quando o firmware chama uma função de "transferir" por byte que controla o CS sozinha.',
  },
  {
    id: 'amostragem',
    title: 'Captura 5: o analisador discorda do terminal',
    context:
      'No terminal do computador chega "OK" certinho. O analisador, de um modelo barato e com a taxa de amostragem no mínimo, decodifica outra coisa.',
    capture: uartCase(8, 8, 7, 2),
    options: [
      'O analisador amostra devagar demais para esse sinal e perde bordas',
      'A placa tem o baud errado',
      'O GND do analisador está solto',
    ],
    answer: 0,
    explain:
      'Com poucas amostras por bit, as bordas caem no lugar errado e o decodificador erra. Amostre pelo menos 4 vezes, de preferência 10, mais rápido que o bit mais curto. Um GND solto também estraga a captura, mas com bordas sujas, não deslocadas.',
  },
];
