import { describe, expect, it } from 'vitest';
import { check } from '../ladder/challenges';
import { initialState, scan, type Bits } from '../ladder/program';
import {
  FAULTS,
  PROJECTS,
  emptyProgram,
  initialPlant,
  measure,
  readPlant,
  stepPlant,
  type FaultId,
  type ProjectId,
} from './plant';

const projects = Object.keys(PROJECTS) as ProjectId[];

/** Runs the reference program on the plant and returns what a student would see. */
function simulate(project: ProjectId, fault: FaultId, seconds = 60) {
  const program = PROJECTS[project].solution();
  const conditions = { cisternEmpty: false, consuming: true };
  let state = initialState();
  let plant = initialPlant();
  const trace: string[] = [];
  let peak = 0;
  for (let t = 0; t < seconds * 1000; t += 50) {
    // B1 is pressed once, one second in.
    const active = new Set(t >= 1000 && t < 1300 ? ['I0'] : []);
    const inputs: Bits = readPlant(project, plant, fault, active, conditions);
    state = scan(program, state, inputs, 50).state;
    const m = measure(project, plant, fault, state.bits);
    plant = stepPlant(project, plant, fault, state.bits, conditions, 50);
    peak = Math.max(peak, plant.level);
    if (t % 500 === 0)
      trace.push(
        [...Object.values(inputs), state.bits.Q0, state.bits.Q1, m.coil, m.contactor, m.current]
          .map(Number)
          .join(','),
      );
  }
  return { plant, peak, trace: trace.join(';'), bits: state.bits };
}

describe('workshop plants', () => {
  it.each(projects)('%s: the reference program passes and the empty one fails', (id) => {
    const { solution, script } = PROJECTS[id];
    expect(check(solution(), script, 'ok')).toEqual({ ok: true, message: 'ok' });
    expect(check(emptyProgram(), script, 'ok').ok).toBe(false);
  });

  it.each(projects)('%s: every fault looks different from the healthy plant', (id) => {
    const traces = PROJECTS[id].faults.map((f) => simulate(id, f).trace);
    expect(new Set(traces).size).toBe(traces.length);
    for (const f of PROJECTS[id].faults) expect(FAULTS[f].explanation.length).toBeGreaterThan(20);
  });

  it('keeps the tank between the floats and overflows with the high float stuck', () => {
    const healthy = simulate('caixa', 'nenhum', 120);
    expect(healthy.peak).toBeGreaterThan(89);
    expect(healthy.peak).toBeLessThan(93);
    expect(healthy.plant.starts).toBeGreaterThan(1);
    expect(simulate('caixa', 'boia-alta').plant.level).toBe(100);
    expect(simulate('caixa', 'fio-boia-baixa', 120).plant.starts).toBeGreaterThan(
      healthy.plant.starts * 2,
    );
  });

  it('stops the conveyor after four boxes and trips the relay on a stalled motor', () => {
    const run = simulate('esteira', 'nenhum');
    expect(run.bits.Q1).toBe(true);
    expect(run.plant.contactor).toBe(false);
    const stalled = simulate('esteira', 'motor-travado');
    expect(stalled.plant.tripped).toBe(true);
    expect(stalled.plant.travel).toBe(0);
  });
});
