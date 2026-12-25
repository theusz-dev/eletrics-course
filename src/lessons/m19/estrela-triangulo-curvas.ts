/**
 * 19.4: line current and speed of the lesson's star-delta circuit, against a
 * direct start (the same circuit with the timer at zero, so delta closes at
 * once), for the <Plot data={…}> of the lesson. Checked in
 * estrela-triangulo.test.ts.
 */
import { Simulator } from '../../engine/analysis/simulator';
import doc from './estrela-triangulo.circuit';

export interface StartTrace {
  t: number;
  current: number;
  rpm: number;
}

/** Presses B1 and records `seconds` of start with the timer at `delay`. */
export function startTrace(delay: number, seconds = 8): StartTrace[] {
  const sim = new Simulator(doc);
  sim.setParam('KT', 'delay', delay);
  sim.refresh();
  sim.setParam('B1', 'pressed', true);
  const out: StartTrace[] = [];
  const steps = Math.round(seconds / sim.dt);
  for (let n = 1; n <= steps; n++) {
    if (n === 20) sim.setParam('B1', 'pressed', false);
    sim.step();
    const r = sim.frame({ samples: false }).readouts;
    out.push({ t: sim.t, current: r['F1.current'] as number, rpm: r['M1.rpm'] as number });
  }
  return out;
}

/** One point every `every` steps, keeping the largest value so no peak is lost. */
function thin(trace: StartTrace[], key: 'current' | 'rpm', every = 5): [number, number][] {
  const out: [number, number][] = [[0, 0]];
  for (let i = 0; i < trace.length; i += every) {
    const slice = trace.slice(i, i + every);
    out.push([slice.at(-1)!.t, Math.max(...slice.map((s) => s[key]))]);
  }
  return out;
}

const both = (key: 'current' | 'rpm', unit: string) => {
  const series = (delay: number, label: string) => ({
    label,
    unit,
    points: thin(startTrace(delay), key),
  });
  return [series(0, 'Partida direta'), series(5, 'Estrela-triângulo (troca em 5 s)')];
};

export const currentSeries = () => both('current', 'A');
export const speedSeries = () => both('rpm', 'rpm');
