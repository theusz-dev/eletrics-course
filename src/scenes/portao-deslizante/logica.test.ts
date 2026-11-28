import { describe, expect, it } from 'vitest';
import { DEFAULTS, initial, limit, press, tick, type GateState } from './logica';

const run = (s: GateState, seconds: number, obstacle = false, cfg = DEFAULTS) => {
  let t = s;
  for (let i = 0; i < seconds * 10; i++) t = tick(t, 0.1, obstacle, cfg);
  return t;
};

describe('sliding gate board logic', () => {
  it('opens to the limit switch and stops', () => {
    const s = run(press(initial(), false), 13);
    expect(s.position).toBe(1);
    expect(s.motion).toBe('parado');
    expect(limit(s)).toBe('abertura');
  });

  it('press cycles open, stop, close', () => {
    let s = run(press(initial(), false), 3);
    s = press(s, false);
    expect(s.motion).toBe('parado');
    s = press(s, false);
    expect(s.motion).toBe('fechando');
    s = run(s, 13);
    expect(s.position).toBe(0);
    expect(limit(s)).toBe('fechamento');
  });

  it('the photocell reverses a closing gate and blocks closing', () => {
    let s = run(press(initial(), false), 13);
    expect(press(s, true).motion).toBe('parado');
    s = run(press(s, false), 2);
    s = tick(s, 0.1, true, DEFAULTS);
    expect(s.motion).toBe('abrindo');
  });

  it('closes by itself after the pause', () => {
    const cfg = { ...DEFAULTS, autoClose: true };
    let s = run(press(initial(), false), 13, false, cfg);
    expect(s.pause).not.toBeNull();
    s = run(s, 3, true, cfg);
    expect(s.motion).toBe('parado');
    s = run(s, 7, false, cfg);
    expect(s.motion).toBe('fechando');
  });
});
