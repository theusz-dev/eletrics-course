/**
 * Lesson 40.1: five design situations and the protocol that fits each one.
 */
export type Protocolo = 'uart' | 'rs485' | 'i2c' | 'spi' | 'can';

export const PROTOCOLOS: Record<Protocolo, string> = {
  uart: 'UART',
  rs485: 'RS-485',
  i2c: 'I2C',
  spi: 'SPI',
  can: 'CAN',
};

export interface Situacao {
  id: string;
  texto: string;
  certo: Protocolo;
  porque: string;
  outros: Partial<Record<Protocolo, string>>;
}

export const SITUACOES: readonly Situacao[] = [
  {
    id: 'sensores',
    texto:
      'Três sensores de temperatura e umidade e um relógio de tempo real, todos na mesma placa, lidos uma vez por segundo. O microcontrolador tem poucos pinos livres.',
    certo: 'i2c',
    porque:
      'Dois fios para todos os chips, cada um com seu endereço. Velocidade de sobra para leituras lentas, e os sensores desse tipo quase sempre falam I2C.',
    outros: {
      spi: 'Funcionaria, mas gasta um pino de seleção por chip: seis ou sete pinos em vez de dois.',
      uart: 'A UART liga dois dispositivos, não um barramento com quatro.',
    },
  },
  {
    id: 'tela',
    texto: 'Uma tela colorida de 320 × 240 que precisa ser redesenhada 30 vezes por segundo.',
    certo: 'spi',
    porque:
      'São 320 × 240 × 2 bytes × 30 = 4,6 MB/s. SPI passa de 20 MHz com facilidade e pode ser alimentado por DMA.',
    outros: {
      i2c: 'Nem a 1 MHz o I2C chega perto de 4,6 MB/s.',
      uart: 'Rápida demais para uma UART comum.',
    },
  },
  {
    id: 'galpao',
    texto:
      'Vinte medidores de energia espalhados num galpão, a até 800 m do painel, num ambiente com motores e inversores.',
    certo: 'rs485',
    porque:
      'Sinal diferencial, que ignora o ruído que chega igual nos dois fios, até 1.200 m, com até 32 dispositivos num par trançado. É a base do Modbus RTU.',
    outros: {
      uart: 'Nível TTL não passa de alguns metros, e o ruído dos motores estragaria os dados.',
      can: 'Tecnicamente possível, mas medidores industriais quase sempre falam Modbus sobre RS-485.',
    },
  },
  {
    id: 'veiculo',
    texto:
      'Seis módulos num veículo (motor, freio, painel, bateria) que precisam trocar mensagens curtas com prioridade e detectar qualquer erro.',
    certo: 'can',
    porque:
      'Feito para isso: qualquer módulo fala quando o barramento está livre, a mensagem de maior prioridade ganha sem colisão, e todo quadro tem CRC e confirmação.',
    outros: {
      rs485:
        'Precisa de um mestre que pergunte a cada um; não tem prioridade nem detecção de erro no hardware.',
      i2c: 'Pensado para dentro de uma placa, não para metros de cabo num carro.',
    },
  },
  {
    id: 'gps',
    texto: 'Um módulo GPS que manda uma linha de texto por segundo com a posição.',
    certo: 'uart',
    porque:
      'Um transmissor e um receptor, fluxo de texto, sem clock compartilhado. É o que quase todo módulo GPS usa.',
    outros: {
      i2c: 'Alguns módulos oferecem, mas a UART é o padrão e a mais simples.',
      spi: 'Precisaria que o microcontrolador buscasse os dados; o GPS manda sozinho.',
    },
  },
];
