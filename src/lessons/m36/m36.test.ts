import { describe, expect, it } from 'vitest';
import { Simulator } from '../../engine/analysis/simulator';
import { CHECKS, OUTAGES, result } from './apagao';
import { bill, CONNECTIONS, pricePerKwh } from './conta';
import { cableLength, sagAt, sagOf, span, SAG_REF, T_REF } from './flecha';
import {
  acCost,
  breakEven,
  dcCost,
  findConductor,
  instantPower,
  line,
  linkLoss,
  metalRelative,
  SYSTEMS,
} from './linha';
import miniatura from './linha-em-miniatura.circuit';
import { street } from './poste';
import { ratioBetween, STAGES, stageCurrent } from './rede';
import { autoTap, BAND, busStatus, busVoltage, LOAD_CURVE, losses, TAP_MAX } from './taps';
import {
  IN_SERVICE,
  operate,
  protection,
  releasedForWork,
  RELEASE_ORDER,
  restored,
  type Bay,
} from './subestacao';

const stage = (id: string) => STAGES.find((s) => s.id === id)!;

describe('36.1 the path of the energy', () => {
  it('raises 13,8 kV to 500 kV and lowers it to 127 V at the outlet', () => {
    expect(ratioBetween(stage('elevadora'), stage('gerador'))).toBeCloseTo(36.2, 1);
    expect(stage('tomada').voltage).toBe(127);
    // 300 MW at 13,8 kV would need 12.551 A per phase; at 500 kV, 346 A.
    expect(stageCurrent(300e6, 13_800)).toBeCloseTo(12_551, -1);
    expect(stageCurrent(300e6, 500_000)).toBeCloseTo(346, 0);
  });
});

describe('36.2 why high voltage', () => {
  const at = (kv: number, conductor: string) =>
    line({ power: 300e6, voltage: kv * 1e3, length: 200e3, conductor: findConductor(conductor) });

  it('gives the numbers of the worked example (300 MW, 200 km)', () => {
    const r138 = at(138, 'caa-322');
    expect(r138.current).toBeCloseTo(1255, 0);
    expect(r138.status).toBe('sobrecarga');
    const r500 = at(500, 'caa-322');
    expect(r500.current).toBeCloseTo(346, 0);
    expect(r500.loss / 1e6).toBeCloseTo(7.56, 1);
    expect(r500.lossShare).toBeCloseTo(0.025, 3);
    expect(r500.status).toBe('boa');
    // Same cable, 3,6 times the voltage: (500/138)² = 13 times less loss.
    expect(r138.loss / r500.loss).toBeCloseTo((500 / 138) ** 2, 6);
    expect(at(13.8, 'caa-322').status).toBe('impossivel');
    expect(at(500, 'caa-4x483').lossShare).toBeCloseTo(0.0042, 4);
  });

  it('runs the bench line: dim lamp without transformers, near full with them', () => {
    const sim = new Simulator(miniatura);
    sim.refresh();
    while (sim.t < 1) sim.step();
    const v = {
      VLA: [] as number[],
      ILA: [] as number[],
      VLB: [] as number[],
      ILB: [] as number[],
    };
    while (sim.t < 1.1) {
      sim.step();
      const r = sim.frame({ samples: false }).readouts;
      for (const [k, list] of Object.entries(v)) list.push(Number(r[k]));
    }
    const rms = (a: number[]) => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length);
    expect(rms(v.VLA)).toBeCloseTo(6.8, 1);
    expect(rms(v.ILA)).toBeCloseTo(1.3, 1);
    expect(rms(v.VLB)).toBeCloseTo(11.5, 1);
    expect(rms(v.ILB)).toBeCloseTo(0.17, 2);
    // Loss in the 4 Ω of each line.
    expect(rms(v.ILA) ** 2 * 4).toBeCloseTo(6.8, 1);
    expect(rms(v.ILB) ** 2 * 4).toBeCloseTo(0.12, 2);
  });
});

describe('36.3 the tap changer', () => {
  it('lets the bus fall out of the band at the evening peak without the regulator', () => {
    expect(busVoltage(3, 0)).toBeGreaterThan(BAND.min);
    expect(busStatus(busVoltage(19, 0))).toBe('baixa');
    expect(busVoltage(19, 0)).toBeCloseTo(0.917, 3);
  });

  it('keeps the bus near 1,00 all day with the automatic taps', () => {
    for (let h = 0; h < 24; h++) {
      const t = autoTap(h);
      expect(Math.abs(t)).toBeLessThanOrEqual(TAP_MAX);
      expect(Math.abs(busVoltage(h, t) - 1)).toBeLessThan(0.008);
    }
    expect(autoTap(3)).toBe(1);
    expect(autoTap(19)).toBe(7);
    expect(LOAD_CURVE).toHaveLength(24);
  });

  it('is above 99 % efficient', () => {
    expect(losses(1).efficiency).toBeCloseTo(0.994, 3);
    expect(losses(0.4).copper).toBeCloseTo(19.2, 1);
  });
});

describe('36.4 three phases', () => {
  it('needs 75 % of the metal with three wires and 100 % with a neutral', () => {
    for (const s of SYSTEMS) expect(metalRelative(s.id)).toBeCloseTo(s.metal, 6);
  });

  it('delivers constant power with three phases and pulsing with one', () => {
    for (const t of [0, 0.001, 0.0042, 0.011]) expect(instantPower(t, 3)).toBeCloseTo(1, 9);
    expect(instantPower(0, 1)).toBeCloseTo(0, 9);
    expect(instantPower(1 / 240, 1)).toBeCloseTo(2, 9);
  });
});

describe('36.5 the sag of the span', () => {
  it('turns heat into sag', () => {
    expect(sagOf(cableLength(SAG_REF))).toBeCloseTo(SAG_REF, 9);
    expect(sagAt(T_REF)).toBeCloseTo(8, 6);
    expect(sagAt(75)).toBeCloseTo(11.49, 1);
    const cold = span(15, 0, 10);
    expect(cold.status).toBe('folga');
    const hot = span(40, 950, 12);
    expect(hot.sag).toBeCloseTo(12.4, 1);
    expect(hot.status).toBe('arco');
  });
});

describe('36.6 AC or DC', () => {
  it('breaks even a little above 600 km', () => {
    expect(breakEven()).toBe(630);
    expect(dcCost(800)).toBeLessThan(acCost(800));
    expect(acCost(300)).toBeLessThan(dcCost(300));
    expect(linkLoss('dc', 800)).toBeCloseTo(0.042, 3);
    expect(linkLoss('ac', 800)).toBeCloseTo(0.0536, 4);
  });
});

describe('36.7 the substation', () => {
  const run = (ids: (string | 'remote')[], interlocks = true) => {
    let b: Bay = IN_SERVICE;
    const out: string[] = [];
    for (const id of ids) {
      if (id === 'remote') {
        b = { ...b, remoteOpen: true };
        continue;
      }
      const r = operate(b, id as never, interlocks);
      if (r.refused) out.push(r.refused);
      b = r.bay;
    }
    return { b, out };
  };

  it('releases the line in the safe order', () => {
    const { b, out } = run(RELEASE_ORDER);
    expect(out).toEqual([]);
    expect(releasedForWork(b)).toBe(true);
  });

  it('refuses a disconnector under load with interlocks, and arcs without them', () => {
    expect(run(['S2']).out).toEqual(['disjuntor-fechado']);
    expect(run(['S2'], false).b.accident).toBe('arco');
  });

  it('refuses to earth a line fed from the other end', () => {
    expect(run(['DJ', 'S2', 'S1', 'ST']).out).toEqual(['linha-energizada']);
    expect(run(['DJ', 'S2', 'S1', 'ST'], false).b.accident).toBe('aterramento');
  });

  it('recloses a transient fault and locks out a permanent one', () => {
    expect(restored('transitoria', true)).toBe(true);
    expect(restored('permanente', true)).toBe(false);
    expect(protection('permanente', true).at(-1)!.t).toBeCloseTo(1.2, 6);
    expect(protection('transitoria', true)).toHaveLength(4);
  });
});

describe('36.8 the pole transformer', () => {
  it('keeps the voltage adequate on a summer evening', () => {
    const r = street({ houses: 40, length: 300, kva: 75, hour: 20, season: 'verao' });
    expect(r.loading).toBeCloseTo(0.81, 2);
    expect(r.atLastHouse).toBeCloseTo(125.8, 1);
    expect(r.status).toBe('adequada');
  });

  it('drops below 117 V at the end of a long street with the winter showers', () => {
    const r = street({ houses: 60, length: 800, kva: 75, hour: 19, season: 'inverno' });
    expect(r.atLastHouse).toBeCloseTo(111.3, 1);
    expect(r.status).toBe('baixa');
    expect(r.overloaded).toBe(true);
    // A bigger transformer does not fix the long cable.
    const big = street({ houses: 60, length: 800, kva: 112.5, hour: 19, season: 'inverno' });
    expect(big.status).toBe('baixa');
    expect(big.overloaded).toBe(false);
  });
});

describe('36.9 the bill', () => {
  it('gives the worked example', () => {
    const b = bill({ previous: 12_345, current: 12_545, connection: 'bi', flag: 'amarela' });
    expect(b.consumption).toBe(200);
    expect(b.flag).toBeCloseTo(3.77, 2);
    expect(b.taxes).toBeCloseTo(48.92, 2);
    expect(b.total).toBeCloseTo(227.69, 2);
    expect(pricePerKwh(b)).toBeCloseTo(1.063, 3);
  });

  it('charges the minimum of the connection', () => {
    const b = bill({ previous: 100, current: 120, connection: 'mono', flag: 'verde' });
    expect(b.billed).toBe(30);
    expect(CONNECTIONS.map((c) => c.minimum)).toEqual([30, 50, 100]);
  });
});

describe('36.10 the outage workshop', () => {
  it('has a different picture for every case', () => {
    const pictures = OUTAGES.map((o) => CHECKS.map((c) => result(o, c.id)).join('|'));
    expect(new Set(pictures).size).toBe(OUTAGES.length);
    for (const o of OUTAGES)
      for (const k of Object.keys(o.results)) expect(CHECKS.some((c) => c.id === k)).toBe(true);
  });
});
