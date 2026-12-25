import { describe, expect, it } from 'vitest';
import { HOPS } from './caminho';
import { NET_CHECKS, NET_FAULTS, netResult } from './casos';
import { LADO_A_LADO, T568A, T568B, testCable } from './crimpagem';
import { CASES, check, reach, sameNetwork } from './enderecos';
import { ACCEPTANCE, CRITICAL, NA, trace, transmission } from './fibra';
import { budget, microwatts, type Link } from './gpon';
import { connect } from './poe';
import { reading, ROUTE_FAULTS } from './rota';
import { coverage, quality, rssi } from './wifi';

describe('the path of a message (30.1)', () => {
  it('turns electricity into light at the ONU and stays light up to the OLT', () => {
    const i = HOPS.findIndex((h) => h.id === 'onu');
    expect(HOPS.slice(0, i).every((h) => h.signal !== 'luz')).toBe(true);
    expect(HOPS.slice(i).every((h) => h.signal === 'luz')).toBe(true);
  });
});

describe('crimping (30.3)', () => {
  it('accepts a straight T568B or T568A cable at 1 Gb/s', () => {
    expect(testCable(T568B, T568B).verdict).toBe('direto');
    expect(testCable(T568A, T568A).speed).toBe('1 Gb/s');
  });
  it('sees T568A on one end and T568B on the other as a crossover', () => {
    expect(testCable(T568A, T568B).verdict).toBe('cruzado');
  });
  it('passes the LED test but splits a pair with the colors side by side', () => {
    const r = testCable(LADO_A_LADO, LADO_A_LADO);
    expect(r.map).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(r.verdict).toBe('par-separado');
  });
  it('falls back to 100 Mb/s with the brown pair open and to nothing with the green one', () => {
    expect(testCable(T568B, T568B, ['m']).speed).toBe('100 Mb/s');
    expect(testCable(T568B, T568B, ['v']).verdict).toBe('aberto-dados');
  });
  it('flags swapped wires and repeated colors', () => {
    const swapped = [...T568B];
    [swapped[0], swapped[1]] = [swapped[1]!, swapped[0]!];
    expect(testCable(swapped, T568B).verdict).toBe('trocado');
    expect(testCable(['bl', 'bl', 'bv', 'a', 'ba', 'v', 'bm', 'm'], T568B).verdict).toBe(
      'repetido',
    );
  });
});

describe('PoE detection (30.4)', () => {
  it('powers only devices with the signature from a standard switch', () => {
    expect(connect('ativo', 'camera-poe').result).toBe('liga');
    expect(connect('ativo', 'notebook').result).toBe('so-dados');
    expect(connect('ativo', 'ap-24v').result).toBe('so-dados');
  });
  it('lets a passive injector burn what does not match', () => {
    expect(connect('passivo24', 'notebook').result).toBe('queima');
    expect(connect('passivo48', 'ap-24v').result).toBe('queima');
    expect(connect('passivo24', 'ap-24v').result).toBe('liga');
    expect(connect('passivo24', 'camera-poe').result).toBe('nao-liga');
  });
});

describe('addresses (30.5)', () => {
  it('compares networks with the mask', () => {
    expect(sameNetwork('192.168.0.50', '192.168.0.1', '255.255.255.0')).toBe(true);
    expect(sameNetwork('192.168.1.50', '192.168.0.1', '255.255.255.0')).toBe(false);
  });
  it('gives each case the clue the lesson describes', () => {
    const by = (id: string) => CASES.find((c) => c.id === id)!.config;
    expect(reach(by('ok'))).toEqual({ local: true, internet: true, names: true, conflict: false });
    expect(reach(by('apipa')).local).toBe(false);
    expect(reach(by('gateway'))).toMatchObject({ local: true, internet: false });
    expect(reach(by('dns'))).toMatchObject({ internet: true, names: false });
    expect(reach(by('conflito')).conflict).toBe(true);
    expect(check(by('dns'), 'site')).toContain('não foi possível encontrar');
  });
});

describe('Wi-Fi coverage (30.6)', () => {
  it('loses more at 5 GHz and through tiles', () => {
    expect(rssi([0, 0], [3, 0], '5')).toBeLessThan(rssi([0, 0], [3, 0], '2.4'));
    expect(rssi([4, 4.8], [4, 5.2], '5')).toBeGreaterThan(rssi([6, 4.8], [6, 5.2], '5'));
  });
  it('leaves the back bedroom without 5 GHz from the living-room corner', () => {
    const q2 = coverage('canto', '5', 'nenhum').rooms.find((r) => r.room.id === 'quarto2')!;
    expect(quality(q2.dbm)).toBe('sem');
  });
  it('cannot relay a mesh node that hears the router too weakly', () => {
    expect(coverage('canto', '5', 'corredor').meshLink!).toBeLessThan(-70);
  });
  it('covers every room at 5 GHz from the centre with a mesh node in the living room', () => {
    expect(coverage('centro', '5', 'sala').rooms.every((r) => r.dbm >= -67)).toBe(true);
    expect(coverage('centro', '5', 'nenhum').rooms.some((r) => r.dbm < -67)).toBe(true);
  });
});

describe('light in a fiber (30.7)', () => {
  it('has the critical angle and numerical aperture the lesson cites', () => {
    expect((CRITICAL * 180) / Math.PI).toBeCloseTo(80.6, 1);
    expect(NA).toBeCloseTo(0.24, 2);
    expect((ACCEPTANCE * 180) / Math.PI).toBeCloseTo(14, 0);
  });
  it('guides a ray inside the cone and loses one outside it', () => {
    expect(trace((8 * Math.PI) / 180, 300).arrived).toBe(true);
    expect(trace((18 * Math.PI) / 180, 300).early).toBe(true);
  });
  it('loses more light the tighter the bend', () => {
    expect(transmission(20)).toBeLessThan(transmission(100));
    expect(transmission(100)).toBeLessThan(transmission(300));
    expect(trace(0, 10).escape).toBeDefined();
  });
});

describe('GPON budget (30.8)', () => {
  const base: Link = {
    first: '8',
    second: '8',
    km: 4,
    connectors: 4,
    splices: 4,
    bendDb: 0,
    dirtyDb: 0,
  };
  it('matches the worked example: 1:8 and 1:8, 4 km', () => {
    const b = budget(base);
    expect(b.total).toBeCloseTo(24.6, 5);
    expect(b.received).toBeCloseTo(-21.6, 5);
    expect(b.status).toBe('bom');
    expect(b.homes).toBe(64);
  });
  it('turns on LOS with a bend and a dirty connector', () => {
    expect(budget({ ...base, bendDb: 6, dirtyDb: 3 }).status).toBe('los');
  });
  it('saturates without splitters', () => {
    expect(
      budget({ ...base, first: '1', second: '1', km: 1, connectors: 2, splices: 0 }).status,
    ).toBe('saturado');
  });
  it('converts dBm to microwatts', () => {
    expect(microwatts(0)).toBeCloseTo(1000, 6);
    expect(microwatts(-30)).toBeCloseTo(1, 6);
  });
});

describe('the loss hunt (30.9)', () => {
  it('reads about −20 dBm at the ONU on a healthy route', () => {
    expect(reading(3)).toBeCloseTo(-19.9, 5);
  });
  it('drops by several dB in one stretch only, the faulty one', () => {
    for (const f of ROUTE_FAULTS) {
      const drops = [0, 1, 2].map((i) => reading(i, f) - reading(i + 1, f));
      expect(drops.filter((d) => d > 3)).toHaveLength(1);
      expect(drops.findIndex((d) => d > 3)).toBe(f.extra.after);
    }
  });
});

describe('the internet that drops (30.10)', () => {
  it('only uses known checks and keeps every fault distinguishable', () => {
    const ids = NET_CHECKS.map((c) => c.id);
    const prints = NET_FAULTS.map((f) => {
      for (const k of Object.keys(f.results)) expect(ids).toContain(k);
      return ids.map((id) => netResult(f, id)).join('|');
    });
    expect(new Set(prints).size).toBe(NET_FAULTS.length);
  });
});
