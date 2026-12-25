import { describe, expect, it } from 'vitest';
import { CARDS, chain, resolution, scale, counts } from './analogico';
import { airPerCycle, forces, initialPneumatic, sensors, stepPneumatic } from './pneumatica';
import { countByHsc, countByScan, maxScanHz, pulseRate, travelMm, truePulses } from './encoder';
import { PROGRAM, activeStep, stationWorld } from './grafcet';
import { initialState, scan } from '../m19/ladder/program';
import { DEFAULT_TUNING, holdingPower, simulate } from './pid';
import { DEFAULT_STOP, stopMany, stoppingDistance } from './parada';
import { crc16, crcOk, hex, initialRegisters, requestFrame, serve, withCrc } from './modbus';
import { ALARMS, DEFAULT_SHIFT, oee, sortAlarms, stamp } from './oee';
import { FAULTS, TESTS, runAll, SEQUENCE } from './separacao';

const [card12, card15] = CARDS as [(typeof CARDS)[0], (typeof CARDS)[0]];

describe('29.2 analog input', () => {
  it('maps 0 to 4 m onto 4 to 20 mA and 1 to 5 V on the 250 Ω shunt', () => {
    const half = chain(2, { signal: 'corrente', broken: false }, card15);
    expect(half.value).toBeCloseTo(12, 6);
    expect(half.shuntVolts).toBeCloseTo(3, 6);
    expect(chain(0, { signal: 'corrente', broken: false }, card15).shuntVolts).toBeCloseTo(1, 6);
    expect(half.level).toBeCloseTo(2, 3);
  });

  it('reads a broken 4–20 mA wire as a fault, and a broken 0–10 V wire as an empty tank', () => {
    const current = chain(3, { signal: 'corrente', broken: true }, card12);
    expect(current.fault).toBe(true);
    const voltage = chain(3, { signal: 'tensao', broken: true }, card12);
    expect(voltage.fault).toBe(false);
    expect(voltage.level).toBe(0);
  });

  it('scales the counts the lesson quotes: 12 mA on 15 bits is 19.660 counts, 2,0 m', () => {
    expect(counts(12, 'corrente', card15)).toBe(19660);
    expect(scale(19660, 'corrente', card15).level).toBeCloseTo(2, 3);
    // 4 m over 3.276 useful counts: about 1,2 mm per count on 12 bits.
    expect(resolution('corrente', card12) * 1000).toBeCloseTo(1.22, 2);
  });
});

describe('29.3 cylinder and valve', () => {
  const on = { y1: true, y2: false, power: true, air: true };
  const run = (kind: 'simples' | 'duplo', cmds: (typeof on)[], ms = 1000) => {
    let s = initialPneumatic();
    for (const c of cmds) for (let t = 0; t < ms; t += 10) s = stepPneumatic(s, kind, c, 10);
    return s;
  };

  it('advances with Y1 and the sensors follow the rod', () => {
    const s = run('simples', [on]);
    expect(sensors(s)).toEqual({ b0: false, b1: true });
  });

  it('on a power cut the single-solenoid valve returns and the double one stays', () => {
    const cut = { ...on, power: false };
    expect(run('simples', [on, cut]).x).toBe(0);
    expect(run('duplo', [on, cut]).x).toBe(100);
    // A pulse is enough for the double one.
    expect(run('duplo', [on, { ...on, y1: false }]).x).toBe(100);
  });

  it('gives the forces the lesson quotes for Ø 32 mm at 6 bar', () => {
    const f = forces(6);
    expect(f.advance).toBeCloseTo(482.5, 0);
    expect(f.retract).toBeCloseTo(414.7, 0);
    expect(airPerCycle(6)).toBeCloseTo(1.04, 2);
  });
});

describe('29.4 encoder', () => {
  it('1 m/s on a 200 mm roller with 1.000 pulses is 300 rpm and 5 kHz', () => {
    const r = pulseRate({ speed: 1, ppr: 1000, scanMs: 10 });
    expect(r.rpm).toBeCloseTo(300, 6);
    expect(r.hz).toBeCloseTo(5000, 6);
  });

  it('the program counts right at low frequency and loses pulses above its limit', () => {
    const slow = { speed: 0.1, ppr: 50, scanMs: 10 };
    expect(pulseRate(slow).hz).toBeLessThan(maxScanHz(10));
    expect(countByScan(slow)).toBeGreaterThanOrEqual(truePulses(slow) - 1);
    const fast = { speed: 1, ppr: 1000, scanMs: 10 };
    expect(countByScan(fast)).toBeLessThan(truePulses(fast) / 10);
    expect(countByHsc(fast)).toBe(5000);
    expect(travelMm(5000, 1000)).toBe(1000);
  });
});

describe('29.5 GRAFCET station', () => {
  const runStation = (fault: Parameters<typeof stationWorld>[0]) => {
    const world = stationWorld(fault);
    let plc = initialState();
    let s = world.initial();
    const steps = new Set<number>();
    for (let i = 0; i < 400; i++) {
      const active = new Set(['I1', ...(i < 3 ? ['I0'] : [])]);
      const r = scan(PROGRAM, plc, world.read(active, s), 50);
      plc = r.state;
      s = world.step(s, plc.bits, 50);
      const step = activeStep(plc.bits);
      if (step !== undefined) steps.add(step);
    }
    return { steps, last: activeStep(plc.bits), s };
  };

  it('runs the whole cycle once and drills the part', () => {
    const r = runStation('nenhum');
    expect([...r.steps].sort()).toEqual([0, 1, 2, 3, 4]);
    expect(r.last).toBe(0);
    expect(r.s.drilled).toBe(true);
  });

  it('stops at the step whose transition never comes', () => {
    expect(runStation('sensor-b-embaixo').last).toBe(2);
    expect(runStation('bobina-y1').last).toBe(1);
  });
});

describe('29.6 oven PID', () => {
  it('a P controller alone stops short of the setpoint (about 18 °C at Kp = 3)', () => {
    const r = simulate({ ...DEFAULT_TUNING, mode: 'P', kp: 3 });
    expect(r.offset).toBeGreaterThan(16);
    expect(r.offset).toBeLessThan(19);
  });

  it('PI removes the offset; the default tuning settles without big overshoot', () => {
    const r = simulate(DEFAULT_TUNING);
    expect(Math.abs(r.offset)).toBeLessThan(0.5);
    expect(r.overshoot).toBeLessThan(10);
    expect(r.settling).toBeDefined();
  });

  it('on-off keeps swinging around the setpoint', () => {
    const r = simulate({ ...DEFAULT_TUNING, mode: 'liga-desliga' });
    expect(r.ripple).toBeGreaterThan(4);
    expect(holdingPower(150)).toBe(62.5);
  });

  it('too much gain makes it oscillate', () => {
    expect(simulate({ ...DEFAULT_TUNING, mode: 'P', kp: 15 }).ripple).toBeGreaterThan(5);
  });
});

describe('29.7 stopping on the conveyor', () => {
  it('the textbook distance: 600 mm/s, 1 s ramp, 18 ms reaction is 310,8 mm', () => {
    expect(stoppingDistance(60, 1, 0.018)).toBeCloseTo(310.8, 1);
  });

  it('one speed spreads the stops over about one scan of travel; two speeds shrink it', () => {
    const one = stopMany(DEFAULT_STOP);
    expect(one.spread).toBeGreaterThan(5);
    expect(one.spread).toBeLessThan(6.5);
    const two = stopMany({ ...DEFAULT_STOP, twoSpeeds: true });
    expect(two.spread).toBeLessThan(1.2);
    expect(two.arrival).toBeCloseTo(100, 0);
  });

  it('a slow-down sensor too close does not slow the belt in time', () => {
    const r = stopMany({ ...DEFAULT_STOP, twoSpeeds: true, slowDistance: 60 });
    expect(r.arrival).toBeGreaterThan(300);
  });
});

describe('29.8 Modbus RTU', () => {
  it('computes the CRC of the classic example 01 03 00 00 00 01 as 84 0A', () => {
    expect(hex(withCrc([1, 3, 0, 0, 0, 1]))).toBe('01 03 00 00 00 01 84 0A');
    expect(crc16([1, 3, 0, 0, 0, 1])).toBe(0x0a84);
  });

  it('reads the output frequency of the inverter at address 3', () => {
    const frame = requestFrame({ address: 3, fn: 3, register: 2, value: 1 });
    const reply = serve(frame, initialRegisters());
    expect(reply.kind).toBe('ok');
    if (reply.kind !== 'ok') return;
    expect(reply.values).toEqual([450]);
    expect(crcOk(reply.frame)).toBe(true);
  });

  it('writes a new reference, ignores other addresses and a bad CRC, refuses read-only registers', () => {
    const write = serve(
      requestFrame({ address: 3, fn: 6, register: 1, value: 300 }),
      initialRegisters(),
    );
    expect(write.kind === 'ok' && write.registers[2]).toBe(300);
    expect(
      serve(requestFrame({ address: 1, fn: 3, register: 2, value: 1 }), initialRegisters()),
    ).toEqual({
      kind: 'nenhuma',
      reason: 'endereco',
    });
    const bad = requestFrame({ address: 3, fn: 3, register: 2, value: 1 });
    bad[3] ^= 1;
    expect(serve(bad, initialRegisters()).kind).toBe('nenhuma');
    const ro = serve(
      requestFrame({ address: 3, fn: 6, register: 2, value: 1 }),
      initialRegisters(),
    );
    expect(ro.kind === 'excecao' && ro.code).toBe(2);
  });
});

describe('29.9 OEE and alarms', () => {
  it('gives the numbers of the worked example', () => {
    const r = oee(DEFAULT_SHIFT);
    expect(r.availability).toBeCloseTo(0.9, 4);
    expect(r.performance).toBeCloseTo(0.7819, 3);
    expect(r.quality).toBeCloseTo(0.9789, 3);
    expect(r.oee).toBeCloseTo(0.689, 3);
  });

  it('puts the cause first only when sorted by time', () => {
    expect(sortAlarms(ALARMS, 'tempo')[0]!.cause).toBe(true);
    expect(sortAlarms(ALARMS, 'prioridade')[0]!.cause).toBeUndefined();
    expect(stamp(1.204)).toBe('14:32:01,204');
  });
});

describe('29.10 sorting conveyor', () => {
  it('sorts every part right when nothing is wrong', () => {
    const r = runAll('nenhum');
    expect(r.done).toBe(SEQUENCE.length);
    expect(r.right).toBe(SEQUENCE.length);
  });

  it('every defect sorts some part wrong, and some test tells it apart', () => {
    for (const fault of FAULTS) {
      const r = runAll(fault);
      expect(r.done, fault).toBe(SEQUENCE.length);
      expect(r.right, fault).toBeLessThan(SEQUENCE.length);
      const telling = TESTS.filter((t) => t.result[fault] !== t.result.nenhum);
      expect(telling, fault).toHaveLength(1);
    }
  });
});
