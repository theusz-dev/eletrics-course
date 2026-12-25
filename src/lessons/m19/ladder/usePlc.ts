/*
 * The scan loop in the page: every 50 ms the PLC reads the buttons and sensors,
 * runs the program and drives the simulated machine. In STOP the outputs are
 * off and the memories are cleared.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { SCAN_MS } from './challenges';
import { initialState, scan, type Bits, type PlcState, type Power, type Program } from './program';

/**
 * What is wired to the PLC: what it reads and what its outputs do. Pure. Keep
 * the object stable between renders (a constant or memoized).
 */
export interface World<S> {
  initial: () => S;
  read: (active: ReadonlySet<string>, state: S) => Bits;
  step: (state: S, outputs: Bits, dtMs: number) => S;
}

export interface Plc<S> {
  running: boolean;
  setRunning: (on: boolean) => void;
  /** Buttons held and switches on, by tag. */
  active: ReadonlySet<string>;
  press: (tag: string) => void;
  release: (tag: string) => void;
  toggle: (tag: string) => void;
  restart: () => void;
  inputs: Bits;
  state: PlcState | undefined;
  power: Record<string, Power>;
  world: S;
}

interface Frame<S> {
  state: PlcState;
  power: Record<string, Power>;
  world: S;
  inputs: Bits;
}

const blank = <S>(world: World<S>): Frame<S> => ({
  state: initialState(),
  power: {},
  world: world.initial(),
  inputs: {},
});

export function usePlc<S>(program: Program, world: World<S>): Plc<S> {
  const [running, setRunningState] = useState(true);
  const [active, setActive] = useState<ReadonlySet<string>>(() => new Set());
  const [frame, setFrame] = useState<Frame<S>>(() => blank(world));
  const programRef = useRef(program);
  const activeRef = useRef(active);
  const current = useRef<Frame<S>>(frame);
  /** Presses not seen by a scan yet: even a very quick tap is read once. */
  const pulses = useRef(new Set<string>());

  useEffect(() => {
    programRef.current = program;
  }, [program]);

  const update = useCallback((change: (set: Set<string>) => void) => {
    const next = new Set(activeRef.current);
    change(next);
    activeRef.current = next;
    setActive(next);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const last = current.current;
      const seen = new Set([...activeRef.current, ...pulses.current]);
      pulses.current.clear();
      const inputs = world.read(seen, last.world);
      if (!running) {
        current.current = { ...last, state: initialState(), power: {}, inputs };
      } else {
        const { state, power } = scan(programRef.current, last.state, inputs, SCAN_MS);
        const next = world.step(last.world, state.bits, SCAN_MS);
        current.current = { state, power, world: next, inputs };
      }
      setFrame(current.current);
    }, SCAN_MS);
    return () => window.clearInterval(timer);
  }, [world, running]);

  const press = useCallback(
    (tag: string) => {
      pulses.current.add(tag);
      update((s) => s.add(tag));
    },
    [update],
  );
  const release = useCallback((tag: string) => update((s) => s.delete(tag)), [update]);
  const toggle = useCallback(
    (tag: string) => update((s) => (s.has(tag) ? s.delete(tag) : s.add(tag))),
    [update],
  );
  const restart = useCallback(() => {
    update((s) => s.clear());
    pulses.current.clear();
    current.current = blank(world);
    setFrame(current.current);
  }, [update, world]);

  return {
    running,
    setRunning: setRunningState,
    active,
    press,
    release,
    toggle,
    restart,
    inputs: frame.inputs,
    state: running ? frame.state : undefined,
    power: frame.power,
    world: frame.world,
  };
}
