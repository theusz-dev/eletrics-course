/**
 * Lesson 41.2: put each piece of a firmware in its layer, then judge which
 * calls cross the boundaries the wrong way.
 */

export type Layer = 'aplicacao' | 'servicos' | 'drivers' | 'bsp' | 'hal';

export const LAYERS: readonly { id: Layer; label: string; rule: string }[] = [
  { id: 'aplicacao', label: 'Aplicação', rule: 'As regras do produto. Não sabe que existe I2C.' },
  {
    id: 'servicos',
    label: 'Serviços',
    rule: 'O que vários produtos reaproveitam: registro, log, console, atualização.',
  },
  {
    id: 'drivers',
    label: 'Drivers',
    rule: 'Um arquivo por chip externo. Não sabe qual é a placa.',
  },
  {
    id: 'bsp',
    label: 'BSP (placa)',
    rule: 'Quais pinos, quais chips, qual clock: só desta placa.',
  },
  { id: 'hal', label: 'HAL', rule: 'Os periféricos deste microcontrolador, por registradores.' },
];

/** Lower number = closer to the hardware. */
export const LEVEL: Record<Layer, number> = {
  aplicacao: 4,
  servicos: 3,
  drivers: 2,
  bsp: 1,
  hal: 0,
};

export interface Piece {
  id: string;
  name: string;
  does: string;
  layer: Layer;
  why: string;
}

export const PIECES: readonly Piece[] = [
  {
    id: 'termostato',
    name: 'termostato.c',
    does: 'Decide ligar ou desligar o aquecedor pela temperatura e pelo modo.',
    layer: 'aplicacao',
    why: 'É a regra do produto: outro produto com o mesmo sensor teria outra regra.',
  },
  {
    id: 'log',
    name: 'log.c',
    does: 'Guarda mensagens com nível e hora num buffer circular.',
    layer: 'servicos',
    why: 'Qualquer produto da empresa usa, e ele não depende de nenhum chip.',
  },
  {
    id: 'sht',
    name: 'sht.c',
    does: 'Manda o comando de medida, confere o CRC e converte para centésimos de grau.',
    layer: 'drivers',
    why: 'Conhece um chip externo e recebe o barramento de fora, sem saber de que placa.',
  },
  {
    id: 'placa',
    name: 'placa_v2.c',
    does: 'Diz que o sensor está no I2C1, o LED no PB3 e o botão no PC13.',
    layer: 'bsp',
    why: 'Só vale para esta placa; a próxima versão tem outro arquivo.',
  },
  {
    id: 'i2c',
    name: 'i2c_stm32.c',
    does: 'Escreve nos registradores CR1, DR e SR1 do periférico I2C, com tempo limite.',
    layer: 'hal',
    why: 'Conhece este microcontrolador e nada mais.',
  },
  {
    id: 'console',
    name: 'console.c',
    does: 'Recebe linhas de texto e chama a função de cada comando registrado.',
    layer: 'servicos',
    why: 'É infraestrutura reaproveitável; os comandos em si são registrados pela aplicação.',
  },
  {
    id: 'flash',
    name: 'w25.c',
    does: 'Lê, grava e apaga uma memória flash SPI, respeitando páginas e o WREN.',
    layer: 'drivers',
    why: 'Um chip externo, ligado por um barramento que vem de fora.',
  },
];

export interface Call {
  id: string;
  from: string;
  to: string;
  what: string;
  ok: boolean;
  why: string;
}

export const CALLS: readonly Call[] = [
  {
    id: 'c1',
    from: 'termostato.c',
    to: 'sht.c',
    what: 'sensor_ler(&medida)',
    ok: true,
    why: 'Para baixo, pela interface do driver.',
  },
  {
    id: 'c2',
    from: 'termostato.c',
    to: 'registradores',
    what: 'GPIOB->BSRR = 1u << 3',
    ok: false,
    why: 'A aplicação pulou três camadas. Na próxima placa, ninguém vai lembrar que esta linha existe.',
  },
  {
    id: 'c3',
    from: 'sht.c',
    to: 'termostato.c',
    what: 'termostato_atualizar(t)',
    ok: false,
    why: 'Um driver chamando a aplicação: agora o driver só funciona neste produto. Use um callback ou um evento.',
  },
  {
    id: 'c4',
    from: 'placa_v2.c',
    to: 'i2c_stm32.c',
    what: 'i2c_iniciar(I2C1, 400000)',
    ok: true,
    why: 'A placa monta o sistema: escolhe o periférico e o entrega ao driver.',
  },
  {
    id: 'c5',
    from: 'w25.c',
    to: 'placa_v2.c',
    what: 'placa_cs_flash(0)',
    ok: false,
    why: 'O driver ficou preso a esta placa. O CS deve chegar ao driver como parâmetro (um pino ou uma função).',
  },
];

export function score(answers: Record<string, Layer | undefined>) {
  return PIECES.filter((p) => answers[p.id] === p.layer).length;
}
