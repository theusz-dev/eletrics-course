/**
 * Lesson 43.5: the same reading encoded as JSON, CBOR, Protocol Buffers and
 * a packed C struct, with real encoders, plus the protocol overhead of MQTT,
 * HTTP and CoAP around it.
 */

export interface Reading {
  device: string;
  deviceNumber: number;
  t: number; // Unix time, s
  tempC: number;
  humidity: number;
  batteryMv: number;
}

export const READING: Reading = {
  device: 'sala-03',
  deviceNumber: 3,
  t: 1798761600,
  tempC: 23.45,
  humidity: 61.2,
  batteryMv: 3710,
};

export type Format = 'json' | 'cbor' | 'protobuf' | 'struct';

export const FORMATS: readonly { id: Format; name: string }[] = [
  { id: 'json', name: 'JSON' },
  { id: 'cbor', name: 'CBOR' },
  { id: 'protobuf', name: 'Protocol Buffers' },
  { id: 'struct', name: 'Struct binária' },
];

export function toJson(r: Reading): number[] {
  const s = JSON.stringify({
    id: r.device,
    t: r.t,
    temp: r.tempC,
    umid: r.humidity,
    bat: r.batteryMv,
  });
  return [...new TextEncoder().encode(s)];
}

// CBOR (RFC 8949), only what the reading needs
function cborHead(major: number, n: number): number[] {
  const m = major << 5;
  if (n < 24) return [m | n];
  if (n < 0x100) return [m | 24, n];
  if (n < 0x10000) return [m | 25, n >> 8, n & 0xff];
  return [m | 26, (n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
}
function cborText(s: string): number[] {
  const b = [...new TextEncoder().encode(s)];
  return [...cborHead(3, b.length), ...b];
}
function cborInt(n: number): number[] {
  return n >= 0 ? cborHead(0, n) : cborHead(1, -1 - n);
}
function cborFloat32(x: number): number[] {
  const dv = new DataView(new ArrayBuffer(4));
  dv.setFloat32(0, x);
  return [0xfa, dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)];
}
export function toCbor(r: Reading): number[] {
  return [
    ...cborHead(5, 5),
    ...cborText('id'),
    ...cborText(r.device),
    ...cborText('t'),
    ...cborInt(r.t),
    ...cborText('temp'),
    ...cborFloat32(r.tempC),
    ...cborText('umid'),
    ...cborFloat32(r.humidity),
    ...cborText('bat'),
    ...cborInt(r.batteryMv),
  ];
}

// Protocol Buffers: message { string id = 1; uint32 t = 2; sint32 temp_c100 = 3;
// uint32 umid_c10 = 4; uint32 bat_mv = 5; }
function varint(n: number): number[] {
  const out: number[] = [];
  let v = n >>> 0;
  while (v >= 0x80) {
    out.push((v & 0x7f) | 0x80);
    v >>>= 7;
  }
  out.push(v);
  return out;
}
const zigzag = (n: number) => ((n << 1) ^ (n >> 31)) >>> 0;
export function toProtobuf(r: Reading): number[] {
  const id = [...new TextEncoder().encode(r.device)];
  return [
    0x0a,
    id.length,
    ...id,
    0x10,
    ...varint(r.t),
    0x18,
    ...varint(zigzag(Math.round(r.tempC * 100))),
    0x20,
    ...varint(Math.round(r.humidity * 10)),
    0x28,
    ...varint(r.batteryMv),
  ];
}

/** struct __attribute__((packed)) { uint16_t dev; uint32_t t; int16_t temp_c100;
 * uint16_t umid_c10; uint16_t bat_mv; } in little-endian. */
export function toStruct(r: Reading): number[] {
  const dv = new DataView(new ArrayBuffer(12));
  dv.setUint16(0, r.deviceNumber, true);
  dv.setUint32(2, r.t, true);
  dv.setInt16(6, Math.round(r.tempC * 100), true);
  dv.setUint16(8, Math.round(r.humidity * 10), true);
  dv.setUint16(10, r.batteryMv, true);
  return [...new Uint8Array(dv.buffer)];
}

export function encode(f: Format, r: Reading = READING): number[] {
  if (f === 'json') return toJson(r);
  if (f === 'cbor') return toCbor(r);
  if (f === 'protobuf') return toProtobuf(r);
  return toStruct(r);
}

export type Transport = 'mqtt' | 'http' | 'coap';
export const TOPIC = 'empresa/v1/sala-03/medida';

/** Bytes the protocol adds around the payload (typical, no TLS). */
export function overhead(t: Transport, payload: number): number {
  if (t === 'mqtt') {
    const topic = 2 + TOPIC.length;
    const rem = topic + payload;
    return 1 + (rem < 128 ? 1 : 2) + topic;
  }
  if (t === 'coap') return 4 + 2 + 1 + 'medida'.length + 1 + 1; // header, token, Uri-Path, format, marker
  // HTTP/1.1 POST with the usual headers
  const h = `POST /v1/dispositivos/sala-03/medidas HTTP/1.1\r\nHost: api.exemplo.com.br\r\nContent-Type: application/json\r\nContent-Length: ${payload}\r\nAuthorization: Bearer 0123456789abcdef0123456789abcdef\r\n\r\n`;
  return h.length;
}

export const toHex = (b: readonly number[]) =>
  b.map((x) => x.toString(16).padStart(2, '0')).join(' ');

/** Airtime at a slow long-range link, in ms. */
export function airtimeMs(bytes: number, bitsPerSecond: number): number {
  return Math.round(((bytes * 8) / bitsPerSecond) * 1000);
}
