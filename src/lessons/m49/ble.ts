/**
 * Lesson 49.8: a Zephyr BLE peripheral with the Environmental Sensing
 * Service. GATT values are little endian (temperature: sint16 in hundredths
 * of a degree; humidity: uint16 in hundredths of a percent).
 */

export type Fase = 'desligado' | 'anunciando' | 'conectado' | 'descoberto' | 'notificando';

export const ORDEM: Fase[] = ['desligado', 'anunciando', 'conectado', 'descoberto', 'notificando'];

export const ACAO: Record<Fase, string> = {
  desligado: 'bt_enable() e bt_le_adv_start()',
  anunciando: 'Conectar pelo celular',
  conectado: 'Descobrir serviços',
  descoberto: 'Assinar notificações',
  notificando: 'Desconectar',
};

export const EXPLICA: Record<Fase, string> = {
  desligado: 'O rádio está desligado. O firmware ainda não chamou bt_enable().',
  anunciando:
    'O sensor manda um pacote de anúncio nos canais 37, 38 e 39 a cada intervalo e dorme entre eles. O celular vê o nome e o serviço 0x181A sem conectar.',
  conectado:
    'Conexão aberta. Os dois combinaram um intervalo de conexão e trocam um pacote curto a cada intervalo, mesmo sem dado novo.',
  descoberto:
    'O celular leu a tabela GATT: o serviço de sensoriamento ambiental, com uma característica de temperatura e outra de umidade. Ler é pedir o valor uma vez.',
  notificando:
    'O celular escreveu 1 no descritor CCC da temperatura. A cada leitura nova, o firmware chama bt_gatt_notify() e o valor desce sem o celular pedir.',
};

export function proxima(f: Fase): Fase {
  const i = ORDEM.indexOf(f);
  return f === 'notificando' ? 'anunciando' : ORDEM[i + 1]!;
}

const hex = (b: number) => b.toString(16).padStart(2, '0').toUpperCase();

/** 0x2A6E Temperature: sint16, 0,01 °C, little endian. */
export function bytesTemperatura(c: number): string {
  const v = Math.round(c * 100) & 0xffff;
  return `${hex(v & 0xff)} ${hex(v >> 8)}`;
}

/** 0x2A6F Humidity: uint16, 0,01 %, little endian. */
export function bytesUmidade(p: number): string {
  const v = Math.round(p * 100) & 0xffff;
  return `${hex(v & 0xff)} ${hex(v >> 8)}`;
}

/** Typical charge of one advertising event on 3 channels at 0 dBm, in µC. */
export const CARGA_ANUNCIO_UC = 10;
export const SONO_UA = 2;

/** Average current while advertising, in µA. */
export function correnteAnuncio(intervaloMs: number): number {
  return SONO_UA + CARGA_ANUNCIO_UC / (intervaloMs / 1000);
}

/** Months on a 220 mAh coin cell, keeping 85 % usable. */
export function mesesNaMoeda(intervaloMs: number): number {
  return (220 * 0.85 * 1000) / correnteAnuncio(intervaloMs) / 730;
}
