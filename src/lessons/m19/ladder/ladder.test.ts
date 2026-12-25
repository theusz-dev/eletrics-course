import { describe, expect, it } from 'vitest';
import { CHALLENGES, challenge, check } from './challenges';
import {
  addFirstContact,
  addOutput,
  addParallel,
  addRung,
  addSeries,
  contacts,
  find,
  parseProgram,
  remove,
  setContact,
  setOutput,
  warnings,
} from './edit';
import {
  BOX_PITCH_MM,
  MACHINES,
  boxAtSensor,
  initialMachine,
  readInputs,
  stepMachine,
} from './machines';
import {
  build,
  coil,
  ctu,
  initialState,
  nc,
  no,
  par,
  rung,
  scan,
  ser,
  ton,
  type Bits,
  type PlcState,
  type Program,
} from './program';

function run(program: Program, state: PlcState, inputs: Bits, ms: number): PlcState {
  for (let t = 0; t < ms; t += 50) state = scan(program, state, inputs, 50).state;
  return state;
}

describe('scan', () => {
  it('evaluates series, parallel and normally closed contacts', () => {
    const program = build(rung(ser(par(no('I0'), no('I1')), nc('I2')), coil('Q0')));
    for (let n = 0; n < 8; n++) {
      const inputs = { I0: !!(n & 1), I1: !!(n & 2), I2: !!(n & 4) };
      const q = run(program, initialState(), inputs, 50).bits.Q0;
      expect(q).toBe((inputs.I0 || inputs.I1) && !inputs.I2);
    }
  });

  it('highlights the power flow node by node', () => {
    const program = build(rung(ser(no('I0'), no('I1')), coil('Q0')));
    const { power } = scan(program, initialState(), { I0: true }, 50);
    const [a, b] = contacts(program.rungs[0]!.logic);
    expect(power[a!.id]).toEqual({ in: true, out: true });
    expect(power[b!.id]).toEqual({ in: true, out: false });
    expect(power[program.rungs[0]!.outputs[0]!.id]!.in).toBe(false);
  });

  it('lets a rung see what the rungs above wrote in the same scan', () => {
    const down = build(rung(no('I0'), coil('M0')), rung(no('M0'), coil('Q0')));
    expect(run(down, initialState(), { I0: true }, 50).bits.Q0).toBe(true);
    const up = build(rung(no('M0'), coil('Q0')), rung(no('I0'), coil('M0')));
    expect(run(up, initialState(), { I0: true }, 50).bits.Q0).toBeFalsy();
    expect(run(up, initialState(), { I0: true }, 100).bits.Q0).toBe(true);
  });

  it('runs an on-delay timer and restarts it when the rung opens', () => {
    const program = build(rung(no('I0'), ton('T0', 1)));
    let state = run(program, initialState(), { I0: true }, 950);
    expect(state.bits.T0).toBe(false);
    state = run(program, state, { I0: true }, 50);
    expect(state.bits.T0).toBe(true);
    state = run(program, state, {}, 50);
    expect(state.bits.T0).toBe(false);
    expect(state.timers.T0!.elapsedMs).toBe(0);
  });

  it('counts rising edges only and resets the counter', () => {
    const program = build(rung(no('I0'), ctu('C0', 2, 'I1')));
    let state = run(program, initialState(), { I0: true }, 500);
    expect(state.counters.C0!.count).toBe(1);
    state = run(program, run(program, state, {}, 50), { I0: true }, 50);
    expect(state.counters.C0!.count).toBe(2);
    expect(state.bits.C0).toBe(true);
    state = run(program, state, { I1: true }, 50);
    expect(state.counters.C0!.count).toBe(0);
    expect(state.bits.C0).toBe(false);
  });

  it('turns an output off when its coil is deleted', () => {
    const program = build(rung(no('I0'), coil('Q0')));
    const state = run(program, initialState(), { I0: true }, 50);
    const edited = remove(program, program.rungs[0]!.outputs[0]!.id).program;
    expect(run(edited, state, { I0: true }, 50).bits.Q0).toBeFalsy();
  });
});

describe('editing', () => {
  it('builds the seal-in rung with the editor operations', () => {
    let program = build(rung(null, coil('Q0')));
    let edit = addFirstContact(program, program.rungs[0]!.id, 'I0');
    edit = addParallel(edit.program, edit.selected!, 'Q0');
    const block = find(edit.program, edit.selected!);
    expect(block?.type === 'node' && block.parent?.kind).toBe('parallel');
    const parallel = (block as { parent: { id: string } }).parent.id;
    edit = addSeries(edit.program, parallel, 'after', 'I1');
    edit = addSeries(edit.program, edit.selected!, 'after', 'I2');
    program = edit.program;
    expect(program.rungs[0]!.logic).toMatchObject({
      kind: 'series',
      items: [{ kind: 'parallel' }, { tag: 'I1' }, { tag: 'I2' }],
    });
    const selo = challenge('selo');
    edit = addRung(program);
    const second = edit.program.rungs[1]!;
    edit = addFirstContact(edit.program, second.id, 'I2');
    edit = setContact(edit.program, edit.selected!, { nc: true });
    edit = setOutput(edit.program, second.outputs[0]!.id, { tag: 'Q1' });
    expect(check(edit.program, selo.script!, 'ok')).toEqual({ ok: true, message: 'ok' });
  });

  it('collapses groups when contacts are removed', () => {
    const program = build(rung(ser(par(no('I0'), no('I1')), no('I2')), coil('Q0')));
    const [a, b, c] = contacts(program.rungs[0]!.logic);
    let next = remove(program, b!.id).program;
    expect(next.rungs[0]!.logic).toMatchObject({ kind: 'series', items: [a, c] });
    next = remove(remove(next, a!.id).program, c!.id).program;
    expect(next.rungs[0]!.logic).toBeNull();
  });

  it('keeps tag and preset consistent with the output type', () => {
    const program = build(rung(no('I0'), coil('Q0')));
    const id = program.rungs[0]!.outputs[0]!.id;
    expect(setOutput(program, id, { type: 'ton' }).program.rungs[0]!.outputs[0]).toEqual({
      id,
      type: 'ton',
      tag: 'T0',
      preset: 3,
    });
    expect(setOutput(program, id, { type: 'ctu' }).program.rungs[0]!.outputs[0]).toMatchObject({
      tag: 'C0',
      preset: 5,
      resetTag: 'I0',
    });
  });

  it('never repeats an id', () => {
    let edit = addRung(build(rung(no('I0'), coil('Q0'))));
    edit = addOutput(edit.program, edit.program.rungs[1]!.id);
    edit = addFirstContact(edit.program, edit.program.rungs[1]!.id);
    edit = addSeries(edit.program, edit.selected!, 'before');
    edit = addParallel(edit.program, edit.selected!);
    const ids = JSON.stringify(edit.program).match(/"id":"[a-z]\d+"/g)!;
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('warns about a double coil and reads back only valid programs', () => {
    const program = build(rung(no('I0'), coil('Q0')), rung(no('I1'), coil('Q0')));
    expect(warnings(program)[0]).toContain('Q0');
    expect(parseProgram(JSON.stringify(program))).toEqual(program);
    expect(parseProgram('{"rungs":[{}],"seq":1}')).toBeNull();
    expect(parseProgram('nope')).toBeNull();
    expect(parseProgram(null)).toBeNull();
  });
});

describe('challenges', () => {
  const checked = CHALLENGES.filter((c) => c.script);

  it.each(checked.map((c) => [c.id, c] as const))('%s: the reference solution passes', (_, c) => {
    expect(check(c.solution(), c.script!, 'ok')).toEqual({ ok: true, message: 'ok' });
  });

  it.each(checked.map((c) => [c.id, c] as const))('%s: the starting program fails', (_, c) => {
    expect(check(c.start(), c.script!, 'ok').ok).toBe(false);
  });

  it('explains a missing seal-in', () => {
    const noSeal = build(rung(ser(no('I0'), no('I1'), no('I2')), coil('Q0')));
    expect(check(noSeal, challenge('selo').script!, 'ok').message).toContain('selo');
  });
});

describe('machines', () => {
  it('reads NF devices as 1 at rest', () => {
    const at = initialMachine();
    expect(readInputs(MACHINES.motor, new Set(), at)).toEqual({ I0: false, I1: true, I2: true });
    expect(readInputs(MACHINES.motor, new Set(['I1']), at).I1).toBe(false);
  });

  it('moves boxes past the sensor only while the motor runs, counting five', () => {
    let state = initialMachine();
    expect(stepMachine(state, {}, 1000)).toBe(state);
    let pulses = 0;
    let before = false;
    while (state.travel < 5 * BOX_PITCH_MM) {
      state = stepMachine(state, { Q0: true }, 50);
      const now = boxAtSensor(state.travel);
      if (now && !before) pulses++;
      before = now;
    }
    expect(pulses).toBe(5);
    expect(state.delivered).toBe(5);
  });
});
