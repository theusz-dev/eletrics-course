/**
 * Lesson 43.3: a BLE environmental sensor seen from a phone app. GATT table
 * with standard 16-bit UUIDs, little-endian encodings of each
 * characteristic, and the current and throughput cost of the connection
 * interval.
 */

export type CharKind = 'temperatura' | 'umidade' | 'bateria' | 'nome';

export interface Characteristic {
  kind: CharKind;
  service: string;
  serviceUuid: string;
  name: string;
  uuid: string;
  props: readonly ('ler' | 'notificar' | 'escrever')[];
  format: string;
}

export const GATT: readonly Characteristic[] = [
  {
    kind: 'nome',
    service: 'Acesso genérico',
    serviceUuid: '0x1800',
    name: 'Nome do dispositivo',
    uuid: '0x2A00',
    props: ['ler'],
    format: 'texto UTF-8',
  },
  {
    kind: 'temperatura',
    service: 'Sensoriamento ambiental',
    serviceUuid: '0x181A',
    name: 'Temperatura',
    uuid: '0x2A6E',
    props: ['ler', 'notificar'],
    format: 'sint16, em centésimos de °C',
  },
  {
    kind: 'umidade',
    service: 'Sensoriamento ambiental',
    serviceUuid: '0x181A',
    name: 'Umidade',
    uuid: '0x2A6F',
    props: ['ler', 'notificar'],
    format: 'uint16, em centésimos de %',
  },
  {
    kind: 'bateria',
    service: 'Bateria',
    serviceUuid: '0x180F',
    name: 'Nível da bateria',
    uuid: '0x2A19',
    props: ['ler', 'notificar'],
    format: 'uint8, em %',
  },
];

export function encodeChar(kind: CharKind, value: number | string): number[] {
  if (kind === 'nome') return [...new TextEncoder().encode(String(value))];
  const v = Number(value);
  if (kind === 'bateria') return [Math.max(0, Math.min(100, Math.round(v)))];
  let raw = Math.round(v * 100);
  if (kind === 'temperatura') raw = Math.max(-32768, Math.min(32767, raw)) & 0xffff;
  else raw = Math.max(0, Math.min(65535, raw));
  return [raw & 0xff, raw >> 8]; // little-endian
}

export function decodeChar(kind: CharKind, bytes: readonly number[]): number | string {
  if (kind === 'nome') return new TextDecoder().decode(new Uint8Array(bytes));
  if (kind === 'bateria') return bytes[0]!;
  let raw = bytes[0]! | (bytes[1]! << 8);
  if (kind === 'temperatura' && raw & 0x8000) raw -= 0x10000;
  return raw / 100;
}

/** Wrong reading when the app reads the two bytes in big-endian order. */
export function decodeBigEndianByMistake(kind: CharKind, bytes: readonly number[]): number {
  let raw = (bytes[0]! << 8) | bytes[1]!;
  if (kind === 'temperatura' && raw & 0x8000) raw -= 0x10000;
  return raw / 100;
}

export interface LinkParams {
  intervalMs: number;
  /** Peripheral latency: connection events the sensor may skip when idle. */
  latency: number;
  mtu: 23 | 247;
}

/** Typical values for a BLE SoC; the datasheet of your chip has the real ones. */
export const EVENT_CHARGE_UC = 15; // µC per connection event (about 5 mA for 3 ms)
export const SLEEP_UA = 3;

export function linkCost(p: LinkParams): {
  eventsPerS: number;
  avgUa: number;
  worstLatencyMs: number;
  payload: number;
  maxBytesPerS: number;
} {
  const effective = p.intervalMs * (p.latency + 1);
  const eventsPerS = 1000 / effective;
  const avgUa = SLEEP_UA + eventsPerS * EVENT_CHARGE_UC;
  const payload = p.mtu - 3;
  // up to 4 notifications per connection event, a conservative figure for phones
  const maxBytesPerS = Math.round((1000 / p.intervalMs) * 4 * payload);
  return {
    eventsPerS: Math.round(eventsPerS * 100) / 100,
    avgUa: Math.round(avgUa * 10) / 10,
    worstLatencyMs: effective,
    payload,
    maxBytesPerS,
  };
}
