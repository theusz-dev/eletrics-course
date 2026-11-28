import { describe, expect, it } from 'vitest';
import { busiest, plan } from './planejador-escada';

const base = {
  points: 2,
  sensor: false,
  boardToFirst: 8,
  between: 5,
  lastToLamp: 2,
  sensorToLamp: 3,
};

describe('staircase planner (17.2)', () => {
  it('uses two three-way switches and one intermediate per extra point', () => {
    expect(plan(base)).toMatchObject({ threeWay: 2, intermediate: 0, sensor: 0 });
    expect(plan({ ...base, points: 4 })).toMatchObject({ threeWay: 2, intermediate: 2 });
  });

  it('runs two travelers between switches and the return to the lamp', () => {
    const b = plan(base);
    expect(b.stretches.map((s) => `${s.from}>${s.to}`)).toEqual([
      'Quadro>Interruptor 1',
      'Interruptor 1>Interruptor 2',
      'Interruptor 2>Lâmpada',
    ]);
    expect(b.stretches[1]!.conductors.filter((c) => c === 'viajante')).toHaveLength(2);
    expect(b.stretches[2]!.conductors).toContain('retorno');
  });

  it('adds the 15 % allowance and rounds up', () => {
    const b = plan(base);
    // travelers: 2 × 5 m = 10 m → 11,5 → 12 m
    expect(b.wire.find((w) => w.role === 'viajante')!.meters).toBe(12);
    // earth: 8 + 5 + 2 = 15 m → 17,25 → 18 m
    expect(b.wire.find((w) => w.role === 'terra')!.meters).toBe(18);
  });

  it('wires the sensor with phase, neutral and its return', () => {
    const b = plan({ ...base, sensor: true });
    expect(b.sensor).toBe(1);
    expect(b.stretches.at(-1)!.conductors).toEqual(['fase', 'neutro', 'retorno do sensor']);
    expect(busiest(b)).toBe(4);
  });
});
