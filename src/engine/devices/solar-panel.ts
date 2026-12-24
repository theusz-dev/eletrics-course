import { bool, defineDevice, num, type NewtonState, type SolutionView } from '../device';
import { Junction } from '../models/junction';
import {
  BYPASS_DIODE,
  TYPICAL_MODULE,
  moduleGroups,
  type CellBlock,
  type PvConditions,
} from '../models/photovoltaic';
import type { MnaSystem } from '../solver/mna';

/** Cells in series between two nodes: a photocurrent, a junction and a shunt. */
class Cells {
  private readonly junction = new Junction();
  private iph = 0;
  private gsh = 0;
  /** Voltage and delivered current at the last solution. */
  voltage = 0;
  current = 0;

  constructor(
    private readonly plus: number,
    private readonly minus: number,
  ) {}

  configure(b: CellBlock): void {
    this.iph = b.iph;
    this.gsh = 1 / b.rsh;
    this.junction.configure(b.junction);
  }

  stamp(m: MnaSystem, nl: NewtonState, x: SolutionView): void {
    const p = this.junction.linearize(x.v(this.plus) - x.v(this.minus), nl);
    m.linearized(this.plus, this.minus, p.v, p.i, p.g);
    m.conductance(this.plus, this.minus, this.gsh);
    m.current(this.minus, this.plus, this.iph * nl.sourceScale);
  }

  conductance(x: SolutionView): number {
    return this.junction.at(x.v(this.plus) - x.v(this.minus)).g + this.gsh;
  }

  update(x: SolutionView, commit: boolean): void {
    this.voltage = x.v(this.plus) - x.v(this.minus);
    this.current = this.iph - this.junction.at(this.voltage).i - this.voltage * this.gsh;
    if (commit) this.junction.commit(this.voltage);
  }

  begin(): void {
    this.junction.begin();
  }

  reset(): void {
    this.junction.reset();
  }
}

/** One group of cells and its bypass diode: positive end, two inner nodes, negative end. */
interface Group {
  top: number;
  inner: number;
  mid: number;
  bottom: number;
  rs: number;
  sunny: Cells;
  weak: Cells;
  bypass: Junction;
  bypassCurrent: number;
}

/**
 * Photovoltaic module. A source whose current follows the light and whose
 * voltage follows the load, with the bypass diodes of the junction box: see
 * models/photovoltaic.ts. A shadow is given by how much of the weakest cell
 * it covers and how many of the groups it touches.
 */
export default defineDevice({
  info: {
    type: 'solar-panel',
    label: 'Painel solar',
    terminals: 'two',
    pins: [
      { name: 'a', offset: [0, 0], label: 'positivo (+)' },
      { name: 'b', offset: [0, 0], label: 'negativo (−)' },
    ],
    params: {
      irradiance: { default: 1000, label: 'Sol (irradiância)', unit: 'W/m²', min: 0, max: 1400 },
      temperature: {
        default: 25,
        label: 'Temperatura das células',
        unit: '°C',
        min: -20,
        max: 100,
      },
      shade: { default: 0, label: 'Parte sombreada da pior célula (0 a 1)', min: 0, max: 1 },
      shadedGroups: {
        default: 3,
        label: 'Grupos de células atingidos pela sombra',
        min: 0,
        max: 3,
      },
      bypass: { default: true, label: 'Diodos de bypass' },
      voc: {
        default: TYPICAL_MODULE.voc,
        label: 'Tensão em aberto (Voc)',
        unit: 'V',
        min: 1,
        max: 100,
      },
      isc: {
        default: TYPICAL_MODULE.isc,
        label: 'Corrente de curto-circuito (Isc)',
        unit: 'A',
        min: 0.01,
        max: 30,
      },
      cells: {
        default: TYPICAL_MODULE.cells,
        label: 'Células em série',
        options: [
          { value: 36, label: '36 células' },
          { value: 60, label: '60 células' },
          { value: 72, label: '72 células' },
        ],
      },
    },
    readouts: ['current', 'voltage', 'power', 'bypassed', 'hotspot'],
    readoutInfo: {
      current: { label: 'Corrente fornecida', unit: 'A' },
      voltage: { label: 'Tensão nos terminais', unit: 'V' },
      power: { label: 'Potência fornecida', unit: 'W' },
      bypassed: { label: 'Grupos contornados pelo diodo de bypass' },
      hotspot: { label: 'Calor na célula sombreada', unit: 'W' },
    },
  },
  referencePin: 'b',
  source: true,
  create({ params, pins: [a, b], node }) {
    const count = TYPICAL_MODULE.groups;
    const groups: Group[] = [];
    let top = a;
    for (let g = 0; g < count; g++) {
      const inner = node();
      const mid = node();
      const bottom = g === count - 1 ? b : node();
      groups.push({
        top,
        inner,
        mid,
        bottom,
        rs: 1,
        sunny: new Cells(inner, mid),
        weak: new Cells(mid, bottom),
        bypass: new Junction(BYPASS_DIODE),
        bypassCurrent: 0,
      });
      top = bottom;
    }
    const configure = () => {
      const conditions: PvConditions = {
        irradiance: num(params, 'irradiance'),
        temperature: num(params, 'temperature'),
        shade: num(params, 'shade'),
        shadedGroups: num(params, 'shadedGroups'),
        bypass: bool(params, 'bypass'),
      };
      const module = {
        cells: Number(params.cells),
        groups: count,
        isc: num(params, 'isc'),
        voc: num(params, 'voc'),
      };
      moduleGroups(module, conditions).forEach((model, k) => {
        const g = groups[k]!;
        g.rs = model.rs;
        g.sunny.configure(model.sunny);
        g.weak.configure(model.weak);
      });
    };
    configure();
    const bypassed = (g: Group) =>
      bool(params, 'bypass') && g.bypassCurrent > 0.02 * num(params, 'isc');
    /** Current out of pin a: what the first group and its bypass diode deliver. */
    let delivered = 0;

    return {
      nonlinear: true,
      beginSolve() {
        for (const g of groups) {
          g.sunny.begin();
          g.weak.begin();
          g.bypass.begin();
        }
      },
      stamp(m, step, x) {
        for (const g of groups) {
          m.conductance(g.top, g.inner, 1 / g.rs);
          g.sunny.stamp(m, step.nl, x);
          g.weak.stamp(m, step.nl, x);
          if (!bool(params, 'bypass')) continue;
          const p = g.bypass.linearize(x.v(g.bottom) - x.v(g.top), step.nl);
          m.linearized(g.bottom, g.top, p.v, p.i, p.g);
        }
      },
      stampAc(m, _ctx, op) {
        for (const g of groups) {
          m.admittance(g.top, g.inner, 1 / g.rs);
          m.admittance(g.inner, g.mid, g.sunny.conductance(op));
          m.admittance(g.mid, g.bottom, g.weak.conductance(op));
          if (bool(params, 'bypass'))
            m.admittance(g.bottom, g.top, g.bypass.at(op.v(g.bottom) - op.v(g.top)).g);
        }
      },
      update(_step, x, ctx) {
        for (const g of groups) {
          g.sunny.update(x, ctx.commit);
          g.weak.update(x, ctx.commit);
          const v = x.v(g.bottom) - x.v(g.top);
          g.bypassCurrent = bool(params, 'bypass') ? g.bypass.at(v).i : 0;
          if (ctx.commit) g.bypass.commit(v);
        }
        const first = groups[0]!;
        delivered = first.sunny.current + first.bypassCurrent;
      },
      pinCurrents(_x, out) {
        out[0] = -delivered;
        out[1] = delivered;
      },
      readouts(_x, out) {
        out('bypassed', groups.filter(bypassed).length);
        out('hotspot', Math.max(0, ...groups.map((g) => -g.weak.voltage * g.weak.current)));
      },
      paramChanged: configure,
      reset() {
        for (const g of groups) {
          g.sunny.reset();
          g.weak.reset();
          g.bypass.reset();
        }
      },
    };
  },
});
