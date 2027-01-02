import { describe, expect, it } from 'vitest';
import { evaluate, type Block } from './arquitetura';
import { simulateWifi, attemptTimes } from './wifi';
import { encodeChar, decodeChar, decodeBigEndianByMistake, linkCost } from './ble';
import { simulateMqtt, MQTT_DEFAULT, offlineDetection } from './mqtt';
import { encode, toHex, overhead, READING } from './formatos';
import { handshake } from './tls';
import { runOta } from './ota';
import { budget, ENERGY_DEFAULT } from './energia';
import { modemCost, lifeYears } from './celular';
import { simulateDay, ALL, NONE } from './oficina';

const D = { localBuffer: false, localControl: false, persistentSessions: false };

describe('43.1 architecture', () => {
  it('everything up means everything works', () => {
    expect(evaluate(new Set(), D).every((f) => f.outcome === 'ok')).toBe(true);
  });
  it('Wi-Fi down loses history without a buffer and delays it with one', () => {
    const w = new Set<Block>(['wifi']);
    expect(evaluate(w, D)[0]!.outcome).toBe('perde');
    expect(evaluate(w, { ...D, localBuffer: true })[0]!.outcome).toBe('atrasa');
  });
  it('local control survives the cloud going away', () => {
    const b = new Set<Block>(['backend']);
    expect(evaluate(b, D)[2]!.outcome).toBe('para');
    expect(evaluate(b, { ...D, localControl: true })[2]!.outcome).toBe('ok');
  });
  it('a persistent session keeps the command for an offline device', () => {
    const w = new Set<Block>(['wifi']);
    expect(evaluate(w, D)[3]!.outcome).toBe('perde');
    expect(evaluate(w, { ...D, persistentSessions: true })[3]!.outcome).toBe('atrasa');
  });
});

describe('43.2 Wi-Fi reconnection', () => {
  const base = { outageS: 180, queueCap: 8, fleet: 500 } as const;
  it('fixed retry reconnects at once but hammers the network', () => {
    const r = simulateWifi({ ...base, strategy: 'fixo' });
    expect(r.attempts).toBe(181);
    expect(r.reconnectDelayS).toBe(0);
    expect(r.peakPerSecond).toBe(500);
  });
  it('backoff tries a handful of times and spreads the fleet', () => {
    const r = simulateWifi({ ...base, strategy: 'exponencial' });
    expect(r.attempts).toBeLessThan(12);
    expect(r.reconnectDelayS).toBeGreaterThan(0);
    expect(r.reconnectDelayS).toBeLessThanOrEqual(90);
    expect(r.peakPerSecond).toBeLessThan(60);
  });
  it('backoff waits are capped', () => {
    const t = attemptTimes({ ...base, outageS: 3600, strategy: 'exponencial' }, 7);
    for (let i = 1; i < t.length; i++) expect(t[i]! - t[i - 1]!).toBeLessThanOrEqual(90);
  });
  it('the queue keeps what fits', () => {
    const r = simulateWifi({ ...base, strategy: 'fixo' });
    expect(r.readings).toBe(18);
    expect(r.kept).toBe(8);
    expect(r.lost).toBe(10);
  });
});

describe('43.3 BLE', () => {
  it('encodes temperature as little-endian sint16 in hundredths', () => {
    expect(encodeChar('temperatura', 23.45)).toEqual([0x29, 0x09]);
    expect(encodeChar('temperatura', -5)).toEqual([0x0c, 0xfe]);
    expect(decodeChar('temperatura', [0x0c, 0xfe])).toBe(-5);
  });
  it('reading in the wrong byte order gives nonsense', () => {
    expect(decodeBigEndianByMistake('temperatura', [0x29, 0x09])).toBe(105.05);
  });
  it('a longer interval costs less current and more latency', () => {
    const fast = linkCost({ intervalMs: 15, latency: 0, mtu: 23 });
    const slow = linkCost({ intervalMs: 1000, latency: 0, mtu: 23 });
    expect(fast.avgUa).toBe(1003);
    expect(slow.avgUa).toBe(18);
    expect(slow.worstLatencyMs).toBe(1000);
    const lat = linkCost({ intervalMs: 100, latency: 4, mtu: 247 });
    expect(lat.worstLatencyMs).toBe(500);
    expect(lat.payload).toBe(244);
  });
});

describe('43.4 MQTT fleet', () => {
  it('QoS 0 loses packets and the outages', () => {
    const r = simulateMqtt(MQTT_DEFAULT);
    expect(r.sent).toBe(6000);
    expect(r.duplicates).toBe(0);
    expect(r.lost).toBe(866);
  });
  it('QoS 1 with queue and persistent backend loses nothing but duplicates', () => {
    const r = simulateMqtt({
      ...MQTT_DEFAULT,
      qos: 1,
      offlineQueue: true,
      persistentBackend: true,
    });
    expect(r.lost).toBe(0);
    expect(r.duplicates).toBeGreaterThan(0);
  });
  it('QoS 1 alone still loses the backend outage', () => {
    const r = simulateMqtt({ ...MQTT_DEFAULT, qos: 1, offlineQueue: true });
    expect(r.lost).toBeGreaterThanOrEqual(290);
  });
  it('last will tells the app in 1.5 keepalives', () => {
    expect(offlineDetection(60, true)).toBe(90);
    expect(offlineDetection(60, false)).toBeNull();
  });
});

describe('43.5 formats', () => {
  it('has the expected sizes', () => {
    expect(encode('json').length).toBe(67);
    expect(encode('struct').length).toBe(12);
    expect(encode('protobuf').length).toBeLessThan(encode('cbor').length);
    expect(encode('cbor').length).toBeLessThan(encode('json').length);
  });
  it('encodes protobuf fields correctly', () => {
    const b = encode('protobuf');
    expect(toHex(b.slice(0, 9))).toBe('0a 07 73 61 6c 61 2d 30 33');
    // temp 2345 zigzag 4690 = 0xd2 0x24
    const i = b.indexOf(0x18);
    expect(b.slice(i, i + 3)).toEqual([0x18, 0xd2, 0x24]);
  });
  it('packs the struct in little-endian', () => {
    expect(toHex(encode('struct'))).toBe('03 00 80 ec 36 6b 29 09 64 02 7e 0e');
  });
  it('starts the CBOR map with five pairs', () => {
    expect(encode('cbor')[0]).toBe(0xa5);
  });
  it('HTTP headers dwarf the payload', () => {
    expect(overhead('http', 12)).toBeGreaterThan(150);
    expect(overhead('coap', 12)).toBeLessThan(20);
    expect(READING.device).toBe('sala-03');
  });
});

describe('43.6 TLS', () => {
  it('connects when all is right', () => {
    const r = handshake('ok', true, false);
    expect(r.connected).toBe(true);
    expect(r.steps.find((s) => s.id === 'cliente')!.status).toBe('pulado');
  });
  it('stops a fake server at the chain check', () => {
    const r = handshake('falso', true, false);
    expect(r.connected).toBe(false);
    expect(r.steps.find((s) => s.status === 'falha')!.id).toBe('cadeia');
  });
  it('connects to the fake server when verification is off', () => {
    const r = handshake('falso', false, false);
    expect(r.connected).toBe(true);
    expect(r.compromised).toBe(true);
  });
  it('fails on an unset clock and on missing client certificate', () => {
    expect(handshake('relogio', true, false).steps.find((s) => s.status === 'falha')!.id).toBe(
      'validade',
    );
    expect(handshake('sem-cert-cliente', true, true).connected).toBe(false);
  });
});

describe('43.7 OTA', () => {
  const on = { verifySignature: true, rollback: true };
  it('updates in the normal case', () => {
    expect(runOta('nenhum', on)).toMatchObject({ end: 'atualizado', running: 'v1.5.0' });
  });
  it('keeps the old version on power loss and corruption', () => {
    expect(runOta('energia', on).end).toBe('mantido');
    expect(runOta('corrompida', on).end).toBe('mantido');
  });
  it('rolls back a crashing image only with rollback enabled', () => {
    expect(runOta('trava', on).end).toBe('rollback');
    expect(runOta('trava', { ...on, rollback: false }).end).toBe('tijolo');
  });
  it('signature check stops a foreign image', () => {
    expect(runOta('assinatura', on).end).toBe('mantido');
    expect(runOta('assinatura', { ...on, verifySignature: false }).end).toBe('invadido');
  });
});

describe('43.8 energy', () => {
  it('the dev board drains two AA in weeks', () => {
    const b = budget(ENERGY_DEFAULT);
    expect(b.days).toBeLessThan(20);
  });
  it('an own board with batching lasts years', () => {
    const b = budget({
      ...ENERGY_DEFAULT,
      board: 'propria',
      batch: 12,
      fastConnect: true,
      tlsResume: true,
    });
    expect(b.days).toBeGreaterThan(365 * 2);
  });
  it('batching lowers the average current', () => {
    const one = budget({ ...ENERGY_DEFAULT, board: 'propria' });
    const twelve = budget({ ...ENERGY_DEFAULT, board: 'propria', batch: 12 });
    expect(twelve.avgUa).toBeLessThan(one.avgUa / 3);
  });
});

describe('43.9 cellular', () => {
  it('PSM trades reachability for battery', () => {
    const c = modemCost('nbiot', 'conectado', 3600);
    const p = modemCost('nbiot', 'psm', 3600);
    expect(c.avgUa).toBeGreaterThan(900);
    expect(p.avgUa).toBeLessThan(80);
    expect(p.commandDelayS).toBe(3600);
    expect(lifeYears(p.avgUa, 19000)).toBeGreaterThan(15);
  });
});

describe('43.10 one day', () => {
  it('no defenses lose most of the afternoon', () => {
    const r = simulateDay(NONE);
    expect(r.lost).toBe(18 + 0 + 1 + 120);
    expect(r.retryMah).toBe(16.5);
  });
  it('all defenses lose one reading and keep the old version', () => {
    const r = simulateDay(ALL);
    expect(r.lost).toBe(1);
    expect(r.duplicates).toBe(1);
    expect(r.version).toBe('v1.4.0');
    expect(r.retryMah).toBe(1.7);
  });
  it('a buffer without atomic writes loses it on brownout', () => {
    expect(simulateDay({ ...ALL, atomicWrite: false }).lost).toBe(13);
  });
});
