import { describe, expect, it } from 'vitest';
import { airAtBoard, meltPoint, pull, temperatures as heat, type Settings } from './arquente';
import { field, inject, NODES, SHORT_CANDIDATES, temperatures, EDGES } from './curto';
import { demand, lineVolts, PHONES, SEQUENCE_FAULTS, supply } from './ligacao';
import { MISSIONS } from './MapaDaPlaca';
import { CHECKS, FAULTS, result } from './notebook';
import { NETS, PARTS, partsOn } from './placa';

describe('the study board', () => {
  it('has unique references and only known nets', () => {
    expect(new Set(PARTS.map((p) => p.ref)).size).toBe(PARTS.length);
    for (const p of PARTS) for (const n of Object.values(p.pins)) expect(NETS[n]).toBeDefined();
  });

  it('keeps the parts inside the board and apart from each other', () => {
    for (const p of PARTS) {
      expect(p.at[0] - p.size[0] / 2, p.ref).toBeGreaterThanOrEqual(0);
      expect(p.at[0] + p.size[0] / 2, p.ref).toBeLessThanOrEqual(70);
      expect(p.at[1] - p.size[1] / 2, p.ref).toBeGreaterThanOrEqual(0);
      expect(p.at[1] + p.size[1] / 2, p.ref).toBeLessThanOrEqual(38);
    }
    for (const a of PARTS)
      for (const b of PARTS) {
        if (a.ref >= b.ref) continue;
        const apart =
          Math.abs(a.at[0] - b.at[0]) >= (a.size[0] + b.size[0]) / 2 ||
          Math.abs(a.at[1] - b.at[1]) >= (a.size[1] + b.size[1]) / 2;
        expect(apart, `${a.ref} × ${b.ref}`).toBe(true);
      }
  });

  it('has the nine capacitors of VDD_MAIN the lesson counts', () => {
    expect(partsOn('VDD_MAIN').filter((p) => p.kind === 'capacitor')).toHaveLength(9);
  });

  it('answers every board-map task with a part or a line that exists', () => {
    for (const ref of ['L2', 'FL1', 'R1']) expect(PARTS.some((p) => p.ref === ref)).toBe(true);
    expect(MISSIONS).toHaveLength(4);
  });
});

describe('the bench supply (27.2)', () => {
  const set = { volts: 4, limit: 2 };
  it('draws nothing before the button on a good phone', () => {
    expect(supply('nenhum', 3, undefined, set).amps).toBe(0);
  });
  it('goes into current limit at once with a short', () => {
    const r = supply('curto', 0.1, undefined, { volts: 4, limit: 1 });
    expect(r.limiting).toBe(true);
    expect(r.amps).toBe(1);
    expect(r.volts).toBeCloseTo(0.25, 5);
  });
  it('stops at 90 mA with the storage fault', () => {
    expect(demand('memoria', 10, 2, 4)).toBeCloseTo(0.09, 2);
  });
  it('steps and falls back to zero with an open inductor', () => {
    expect(demand('bobina-l2', 2.5, 2, 4)).toBeGreaterThan(0.03);
    expect(demand('bobina-l2', 4, 2, 4)).toBe(0);
  });
  it('leaks 25 mA before the button on phone F', () => {
    expect(demand('fuga', 1, undefined, 4)).toBeCloseTo(0.025, 2);
  });
  it('does not start below the undervoltage lockout', () => {
    expect(demand('nenhum', 5, 1, 3.2)).toBe(0);
  });
  it('has one phone per pattern', () => {
    expect(new Set(PHONES.map((p) => p.pattern)).size).toBe(PHONES.length);
  });
});

describe('the power-up sequence (27.4)', () => {
  it('brings every line up on a good board', () => {
    expect(lineVolts('nenhum', 'depois10', 'VDD_CPU')).toBe(0.8);
    expect(lineVolts('nenhum', 'depois10', 'BL_OUT')).toBe(20);
    expect(lineVolts('nenhum', 'apertando', 'PWR_KEY')).toBe(0);
  });
  it('gives each fault the clue the lesson describes', () => {
    expect(lineVolts('botao', 'apertando', 'PWR_KEY')).toBe(1.8);
    expect(lineVolts('fl1', 'antes', 'VBAT_CON')).toBe(3.85);
    expect(lineVolts('fl1', 'antes', 'VBAT')).toBe(0);
    expect(lineVolts('bobina-l2', 'depois1', 'VDD_CPU')).toBe(0.8);
    expect(lineVolts('bobina-l2', 'depois1', 'PP1V1')).toBe(0);
    expect(lineVolts('bobina-l2', 'depois10', 'VDD_CPU')).toBe(0);
    expect(lineVolts('memoria', 'depois10', 'RESET_N')).toBe(1.8);
    expect(lineVolts('memoria', 'depois10', 'BL_OUT')).toBe(3.5);
    expect(lineVolts('pmic', 'antes', 'PP1V8_AON')).toBe(0);
    expect(lineVolts('pmic', 'antes', 'PWR_KEY')).toBe(0);
  });
  it('points each fault to a part of the board', () => {
    for (const f of SEQUENCE_FAULTS) expect(PARTS.some((p) => p.ref === f.answer)).toBe(true);
  });
});

describe('the short hunt (27.5)', () => {
  it('joins every part of VDD_MAIN by copper', () => {
    for (const short of SHORT_CANDIDATES) expect(field('C1', short).ohms).toBeGreaterThan(0.07);
    expect(EDGES.length).toBeGreaterThan(NODES.length - 1);
  });

  it('matches the worked example: C6 shorted, 1 V and 1 A at C1', () => {
    const f = field('C1', 'C6');
    const inj = inject(f, 'C6', { volts: 1, limit: 1 });
    expect(inj.limiting).toBe(true);
    expect(inj.volts).toBeCloseTo(0.15, 2);
    const k = (r: string) => NODES.findIndex((p) => p.ref === r);
    expect(inj.node[k('C1')]! * 1000).toBeCloseTo(99, 0);
    expect(inj.node[k('C4')]! * 1000).toBeCloseTo(96, 0);
    expect(inj.node[k('C6')]! * 1000).toBeCloseTo(80, 0);
    const t = temperatures(inj, 20);
    expect(t[k('C6')]).toBeCloseTo(38, 0);
    expect(Math.max(...t)).toBe(t[k('C6')]);
  });

  it('reads the lowest millivolts at the short, wherever it is', () => {
    for (const short of SHORT_CANDIDATES) {
      const inj = inject(field('C1', short), short, { volts: 1, limit: 1 });
      const low = Math.min(...inj.node);
      expect(inj.node[NODES.findIndex((p) => p.ref === short)]).toBeCloseTo(low, 9);
    }
  });
});

describe('the hot air station (27.8)', () => {
  const base: Settings = {
    part: 'c0402',
    temp: 350,
    flow: 4,
    distance: 10,
    flux: true,
    preheat: false,
    kapton: false,
  };
  const timeTo = (s: Settings, c: number) => {
    let t = 0;
    while (heat(s, t).part < c && t < 200) t += 0.1;
    return t;
  };
  it('brings about 245 °C to the board with the starting settings', () => {
    expect(airAtBoard(base)).toBeCloseTo(245, 0);
  });
  it('melts the 0402 in about 5 s and the BGA in about 66 s, or 29 s preheated', () => {
    expect(timeTo(base, 217)).toBeCloseTo(5.1, 0);
    expect(timeTo({ ...base, part: 'bga' }, 217)).toBeCloseTo(66, -1);
    expect(timeTo({ ...base, part: 'bga', preheat: true }, 217)).toBeCloseTo(29, -1);
  });
  it('blows small parts away with strong air and tears pads when pulled early', () => {
    expect(pull({ ...base, flow: 8 }, 6, heat(base, 6)).problems).toContain('voou');
    expect(pull(base, 2, heat(base, 2)).problems).toContain('arrancou');
    expect(pull(base, 8, heat(base, 8)).ok).toBe(true);
  });
  it('needs more heat without flux', () => {
    expect(meltPoint({ ...base, flux: false })).toBeGreaterThan(meltPoint(base));
  });
  it('keeps the connector safe under kapton', () => {
    const hot = { ...base, part: 'bga' as const, temp: 470 };
    expect(heat(hot, 80).neighbour).toBeGreaterThan(230);
    expect(heat({ ...hot, kapton: true }, 80).neighbour).toBeLessThan(230);
  });
});

describe('the laptop workshop (27.10)', () => {
  it('gives every fault at least one check that differs from normal', () => {
    for (const f of FAULTS) {
      const differs = CHECKS.some((c) => result(f, c.id) !== c.normal);
      expect(differs, f.id).toBe(true);
      for (const id of Object.keys(f.results)) expect(CHECKS.some((c) => c.id === id)).toBe(true);
    }
  });
  it('tells every pair of faults apart', () => {
    for (const a of FAULTS)
      for (const b of FAULTS) {
        if (a.id >= b.id) continue;
        expect(CHECKS.some((c) => result(a, c.id) !== result(b, c.id))).toBe(true);
      }
  });
});
