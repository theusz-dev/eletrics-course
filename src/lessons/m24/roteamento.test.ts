import { describe, expect, it } from 'vitest';
import {
  decodeTracks,
  DRIVER_PADS,
  encodeTracks,
  GROUND_PLANE,
  isLoadNet,
  NETS,
  REFERENCE_TRACKS,
  type NetId,
  type Track,
} from '../../three/parts/_driver-board-layout';
import {
  airwires,
  autoRoute,
  checkRules,
  clearanceBetween,
  dogleg,
  RULES,
  traceResistance,
  traceRise,
  traceWidth,
} from './roteamento';

describe('trace heating (IPC-2221, outer layer)', () => {
  it('matches the values quoted in lesson 24.4', () => {
    expect(traceRise(5, 1)).toBeCloseTo(54, -1);
    expect(traceRise(5, 3)).toBeGreaterThan(8);
    expect(traceRise(5, 3)).toBeLessThan(10);
    expect(traceRise(10, 3)).toBeGreaterThan(40);
    expect(traceRise(10, 3, 70)).toBeLessThan(RULES.maxRise);
  });

  it('inverts to the width that gives the same heating', () => {
    for (const amps of [0.5, 2, 5, 10])
      expect(traceRise(amps, traceWidth(amps, 20))).toBeCloseTo(20, 6);
  });

  it('computes the resistance of a trace', () => {
    expect(traceResistance(25, 2)).toBeCloseTo(0.00614, 4);
  });
});

describe('the board', () => {
  it('has pads that respect the clearances by themselves', () => {
    for (const a of DRIVER_PADS)
      for (const b of DRIVER_PADS) {
        if (a.id >= b.id || a.net === b.net) continue;
        const gap = Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) - (a.size + b.size) / 2;
        expect(gap, `${a.id} ${b.id}`).toBeGreaterThan(clearanceBetween(a.net, b.net));
      }
  });

  it('keeps the ground plane away from the load side', () => {
    const right = Math.max(...GROUND_PLANE.map(([x]) => x));
    for (const pad of DRIVER_PADS.filter((p) => isLoadNet(p.net)))
      expect(pad.at[0] - pad.size / 2 - right).toBeGreaterThanOrEqual(RULES.isolation);
  });
});

describe('the reference routing', () => {
  it('connects everything and passes the rules with 5 A', () => {
    expect(airwires(REFERENCE_TRACKS, true)).toEqual([]);
    expect(checkRules(REFERENCE_TRACKS, 5)).toEqual([]);
  });

  it('needs thicker copper for 10 A', () => {
    expect(checkRules(REFERENCE_TRACKS, 10).map((p) => p.kind)).toEqual([
      'calor',
      'calor',
      'calor',
    ]);
    expect(checkRules(REFERENCE_TRACKS, 10, 70)).toEqual([]);
  });

  it('survives the trip through the part prop', () => {
    expect(decodeTracks(encodeTracks(REFERENCE_TRACKS))).toEqual(REFERENCE_TRACKS);
    expect(decodeTracks('lixo|VCC:0:1,1;2,2|XX:1:1,1;2,2|VCC:1:1,1')).toEqual([]);
  });
});

describe('checks', () => {
  const only = (net: NetId, width: number, ...points: [number, number][]): Track[] => [
    { net, width, points },
  ];

  it('reports a short, a tight gap and copper too close to the edge', () => {
    expect(checkRules(only('SIN', 0.5, [6, 20], [6, 15]), 1)[0]).toMatchObject({ kind: 'curto' });
    expect(checkRules(only('SIN', 0.5, [7.75, 18], [7.75, 15]), 1)[0]).toMatchObject({
      kind: 'distancia',
    });
    expect(checkRules(only('GND', 0.5, [0.5, 20], [0.5, 25]), 1)[0]).toMatchObject({
      kind: 'borda',
    });
  });

  it('reports a wide common trace that crowds the coil pins', () => {
    const kinds = checkRules(only('COM', 4, [30.6, 20], [55.95, 20]), 5).map((p) => p.kind);
    expect(kinds).toContain('isolacao');
  });

  it('counts the ground pads as missing without the plane', () => {
    const gnd = (plane: boolean) => airwires([], plane).filter((w) => w.net === 'GND').length;
    expect(gnd(true)).toBe(0);
    expect(gnd(false)).toBe(3);
  });
});

describe('the router', () => {
  const routeAll = (plane: boolean, widthOf: (net: NetId) => number) => {
    const tracks: Track[] = [];
    const order: NetId[] = ['COM', 'NA', 'NF', 'BASE', 'SIN', 'LED', 'COL', 'VCC', 'GND'];
    for (const net of order)
      for (;;) {
        const t = autoRoute(net, widthOf(net), tracks, plane);
        if (!t) break;
        tracks.push(t);
      }
    return tracks;
  };

  it.each([true, false])('routes the whole board (ground plane: %s)', (plane) => {
    const tracks = routeAll(plane, (net) => (isLoadNet(net) ? 3 : 0.5));
    expect(airwires(tracks, plane)).toEqual([]);
    expect(checkRules(tracks, 5)).toEqual([]);
  });

  it('gives up when the width does not fit', () => {
    expect(autoRoute('COM', 5, [], true)).toBeNull();
    for (const net of NETS) expect(autoRoute(net, 5, REFERENCE_TRACKS, true)).toBeNull();
  });

  it('draws 45° corners', () => {
    expect(dogleg([0, 0], [5, 2])).toEqual([
      [0, 0],
      [3, 0],
      [5, 2],
    ]);
    expect(dogleg([0, 0], [2, 2])).toHaveLength(2);
  });
});
