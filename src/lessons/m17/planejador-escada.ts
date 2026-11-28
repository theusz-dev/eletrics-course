/*
 * Lesson 17.2: plan the staircase lighting. From the number of control
 * points, the presence sensor and the distances, it lists the switches and
 * the conductors in each stretch of conduit (with a 15 % allowance for the
 * boxes and the bends), the way an electrician fills a material list.
 *
 * The wiring is the one of lesson 7.6: phase to the common of the first
 * three-way switch; two travelers between consecutive switches (through the
 * intermediate ones); the return from the common of the last switch to the
 * lamp; neutral and protective earth from the board to the lamp. A presence
 * sensor (3-wire) needs phase, neutral and its own return to the lamp.
 */

export interface StairPlan {
  /** Control points (switches), 2 to 5. */
  points: number;
  sensor: boolean;
  /** Board to the first switch box (m). */
  boardToFirst: number;
  /** Between two consecutive switch boxes (m). */
  between: number;
  /** Last switch box to the lamp (m). */
  lastToLamp: number;
  /** Sensor box to the lamp (m). */
  sensorToLamp: number;
}

export interface Stretch {
  from: string;
  to: string;
  meters: number;
  conductors: string[];
}

export interface Bill {
  threeWay: number;
  intermediate: number;
  sensor: number;
  stretches: Stretch[];
  /** Total wire per role (m), with the allowance, rounded up to whole metres. */
  wire: { role: string; meters: number }[];
}

export const ALLOWANCE = 1.15;

export function plan(p: StairPlan): Bill {
  const n = Math.min(5, Math.max(2, Math.round(p.points)));
  const stretches: Stretch[] = [
    {
      from: 'Quadro',
      to: 'Interruptor 1',
      meters: p.boardToFirst,
      conductors: ['fase', 'neutro', 'terra'],
    },
  ];
  for (let i = 1; i < n; i++)
    stretches.push({
      from: `Interruptor ${i}`,
      to: `Interruptor ${i + 1}`,
      meters: p.between,
      conductors: ['viajante', 'viajante', 'neutro', 'terra'],
    });
  stretches.push({
    from: `Interruptor ${n}`,
    to: 'Lâmpada',
    meters: p.lastToLamp,
    conductors: ['retorno', 'neutro', 'terra'],
  });
  if (p.sensor)
    stretches.push({
      from: 'Lâmpada',
      to: 'Sensor de presença',
      meters: p.sensorToLamp,
      conductors: ['fase', 'neutro', 'retorno do sensor'],
    });

  const totals = new Map<string, number>();
  for (const s of stretches)
    for (const c of s.conductors) totals.set(c, (totals.get(c) ?? 0) + s.meters);
  const wire = [...totals.entries()].map(([role, m]) => ({
    role,
    meters: Math.ceil(m * ALLOWANCE),
  }));

  return { threeWay: 2, intermediate: n - 2, sensor: p.sensor ? 1 : 0, stretches, wire };
}

/** Number of conductors in the busiest stretch (for choosing the conduit size). */
export const busiest = (b: Bill) => Math.max(...b.stretches.map((s) => s.conductors.length));
