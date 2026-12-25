import { describe, expect, it } from 'vitest';
import { findDevice } from '../../engine/devices';
import { APPLIANCES, LEADS, measure, pickFault, reading, type ApplianceId } from './bancada';
import compressor from './compressor.circuit';
import ferro from './ferro.circuit';
import liquidificador from './liquidificador.circuit';

const read = (appliance: ApplianceId, fault: string, a: string, b: string) => {
  const it = APPLIANCES[appliance];
  return measure(
    it,
    it.faults.find((f) => f.id === fault)!,
    a,
    b,
  );
};

describe('iron on the bench', () => {
  it('uses the element of the simulated iron', () => {
    const element = ferro.elements.find((e) => e.id === 'R1')!;
    const { voltage, power } = (element as { params: { voltage: number; power: number } }).params;
    const part = APPLIANCES.ferro.parts.find((p) => p.id === 'resistencia')!;
    expect(part.ohms).toBeCloseTo(voltage ** 2 / power, 1);
  });

  it('reads the element through the plug when only the insulation failed', () => {
    expect(reading(read('ferro', 'fuga', 'P1', 'P2'))).toBe('13,9 Ω');
    expect(reading(read('ferro', 'fuga', 'P1', 'B'))).toBe('3,0 kΩ');
  });

  it('reads OL to the base when the insulation is good', () => {
    for (const f of ['cabo', 'termostato', 'fusivel', 'resistencia'])
      for (const p of ['P1', 'P2', 'R1', 'R2']) expect(read('ferro', f, p, 'B')).toBe(Infinity);
  });

  it.each([
    ['cabo', 'P1', 'T1'],
    ['termostato', 'T1', 'T2'],
    ['fusivel', 'T2', 'R1'],
    ['resistencia', 'R1', 'R2'],
  ])('shows OL only across the open part: %s', (fault, a, b) => {
    expect(read('ferro', fault, 'P1', 'P2')).toBe(Infinity);
    const pairs = [
      ['P1', 'T1'],
      ['T1', 'T2'],
      ['T2', 'R1'],
      ['R1', 'R2'],
      ['R2', 'P2'],
    ];
    for (const [x, y] of pairs)
      expect(Number.isFinite(read('ferro', fault, x!, y!))).toBe(!(x === a && y === b));
  });
});

describe('fan on the bench', () => {
  it('reads one winding from F or A to C, and both in series from F to A', () => {
    expect(reading(read('ventilador', 'bucha', 'F', 'C'))).toBe('35,2 Ω');
    expect(reading(read('ventilador', 'bucha', 'A', 'C'))).toBe('35,2 Ω');
    expect(reading(read('ventilador', 'bucha', 'F', 'A'))).toBe('70,2 Ω');
  });

  it('gives the same readings for the capacitor and the bushing: other tests tell them apart', () => {
    const points = APPLIANCES.ventilador.points.map((p) => p.id);
    for (const a of points)
      for (const b of points)
        expect(read('ventilador', 'capacitor', a, b)).toBe(read('ventilador', 'bucha', a, b));
  });

  it('hides the open auxiliary winding from the plug', () => {
    expect(reading(read('ventilador', 'auxiliar', 'P1', 'P2'))).toBe('35,6 Ω');
    expect(read('ventilador', 'auxiliar', 'A', 'C')).toBe(Infinity);
  });
});

describe('blender and compressor on the bench', () => {
  it('uses the resistance of the simulated blender motor', () => {
    const motor = findDevice('universal-motor')!.info.params.resistance!.default;
    const ohms = APPLIANCES.liquidificador.parts
      .filter((p) => ['campo1', 'induzido', 'campo2'].includes(p.id))
      .reduce((sum, p) => sum + p.ohms, 0);
    expect(ohms).toBe(motor);
    expect(liquidificador.elements.some((e) => e.type === 'universal-motor')).toBe(true);
    expect(reading(read('liquidificador', 'mancal', 'P1', 'P2'))).toBe('9,4 Ω');
  });

  it('uses the windings of the simulated compressor', () => {
    const m = compressor.elements.find((e) => e.id === 'M1') as unknown as {
      params: { power: number; auxResistance: number };
    };
    // 7 Ω per winding in the 250 W reference motor, scaled by 1/P.
    const run = (7 * 250) / m.params.power;
    const ohms = (id: string) => APPLIANCES.compressor.parts.find((p) => p.id === id)!.ohms;
    expect(ohms('marcha')).toBeCloseTo(run, -0.5);
    expect(ohms('partida')).toBeCloseTo(run + m.params.auxResistance, -0.5);
  });

  it('adds C–R and C–S between S and R', () => {
    expect(reading(read('compressor', 'rele', 'S', 'R'))).toBe('50,2 Ω');
    expect(read('compressor', 'rele', 'L1', 'L2')).toBe(Infinity);
    expect(reading(read('compressor', 'fuga', 'C', 'B'))).toBe('3,0 kΩ');
  });

  it('every fault can be told apart from the others', () => {
    for (const a of Object.values(APPLIANCES)) {
      const points = a.points.map((p) => p.id);
      const seen = a.faults.map((f) =>
        JSON.stringify([
          points.map((x) => points.map((y) => reading(measure(a, f, x, y)))),
          (a.tests ?? []).map((t) => f.tests?.[t.id] ?? t.normal),
        ]),
      );
      expect(new Set(seen).size, a.id).toBe(a.faults.length);
    }
  });
});

describe('readings and faults', () => {
  it('shows the leads when the probes touch', () => {
    expect(read('ferro', 'cabo', 'P1', 'P1')).toBe(LEADS);
    expect(reading(Infinity)).toBe('OL');
  });

  it('never repeats the last fault and reaches every one', () => {
    for (const a of Object.values(APPLIANCES)) {
      const seen = new Set<string>();
      for (let turn = 0; turn < a.faults.length; turn++) {
        expect(pickFault(a, turn + 1).id).not.toBe(pickFault(a, turn).id);
        seen.add(pickFault(a, turn).id);
      }
      expect(seen.size).toBe(a.faults.length);
    }
  });
});
