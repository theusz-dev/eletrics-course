/**
 * The KiCad project of the workshop board (lesson 24.8), generated from the
 * same layout as the 3D part and the Gerber files. The committed files in
 * `public/kicad/modulo-rele.zip` are checked against this in ./kicad.test.ts.
 * File format: KiCad 7, which newer versions open and convert.
 */
import {
  DRIVER_BOARD,
  DRIVER_HOLES,
  DRIVER_PADS,
  DRIVER_PARTS,
  DRIVER_SLOTS,
  driverSilk,
  GROUND_PLANE,
  NETS,
  PLANE_GAP,
  REFERENCE_TRACKS,
  type NetId,
} from '../../three/parts/_driver-board-layout';
import type { Point } from '../../three/pcb/layout';
import { zip } from './gerber';
import { RULES } from './roteamento';

export const KICAD_NAME = 'modulo-rele';

const n = (v: number) => String(Math.round(v * 1000) / 1000);

/** Stable ids, so that regenerating does not change the files. */
function uuid(seed: string): string {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (const c of seed) {
    a = Math.imul(a ^ c.charCodeAt(0), 0x01000193) >>> 0;
    b = Math.imul(b ^ c.charCodeAt(0), 0x85ebca6b) >>> 0;
  }
  const hex = (v: number) => v.toString(16).padStart(8, '0');
  const h = hex(a) + hex(b) + hex(a ^ b) + hex(Math.imul(a, 31) >>> 0);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export const VALUES: Record<string, string> = {
  J1: 'Borne 3 vias',
  C1: '100uF 25V',
  R1: '1k',
  R2: '1k',
  LD1: 'LED verde 3mm',
  Q1: 'BC337',
  D1: '1N4148',
  K1: 'Rele 5V',
  J2: 'Borne 3 vias',
};

const netNumber = (net: NetId) => NETS.indexOf(net) + 1;
/** Sheet position of the board's top-left corner (mm). */
const ORIGIN: Point = [100, 60];
const at = ([x, y]: Point) => `${n(x + ORIGIN[0])} ${n(y + ORIGIN[1])}`;

/* ---------------------------------------------------------------- pcb -- */

export function kicadPcb(): string {
  const out: string[] = [
    '(kicad_pcb (version 20221018) (generator pcbnew)',
    `  (general (thickness ${DRIVER_BOARD.thickness}))`,
    '  (paper "A4")',
    '  (layers',
    '    (0 "F.Cu" signal) (31 "B.Cu" signal)',
    '    (36 "B.SilkS" user "B.Silkscreen") (37 "F.SilkS" user "F.Silkscreen")',
    '    (38 "B.Mask" user) (39 "F.Mask" user)',
    '    (44 "Edge.Cuts" user) (46 "B.CrtYd" user "B.Courtyard") (47 "F.CrtYd" user "F.Courtyard")',
    '  )',
    '  (setup (pad_to_mask_clearance 0.05))',
    '  (net 0 "")',
    ...NETS.map((net) => `  (net ${netNumber(net)} "${net}")`),
  ];

  for (const part of DRIVER_PARTS) {
    out.push(
      `  (footprint "curso:${part.ref}" (layer "F.Cu") (tstamp ${uuid(part.ref)})`,
      `    (at ${at(part.at)})`,
      `    (attr through_hole)`,
      `    (fp_text reference "${part.ref}" (at ${n(part.label[0] - part.at[0])} ${n(part.label[1] - part.at[1])}) (layer "F.Fab") (effects (font (size 1 1) (thickness 0.15))))`,
      `    (fp_text value "${VALUES[part.ref]}" (at 0 0) (layer "F.Fab") (effects (font (size 1 1) (thickness 0.15))))`,
    );
    for (const pad of DRIVER_PADS.filter((p) => p.id.startsWith(`${part.ref}.`))) {
      const [, pin] = pad.id.split('.');
      out.push(
        `    (pad "${pin}" thru_hole ${pad.shape === 'square' ? 'rect' : 'circle'} (at ${n(pad.at[0] - part.at[0])} ${n(pad.at[1] - part.at[1])}) (size ${pad.size} ${pad.size}) (drill ${pad.drill}) (layers "*.Cu" "*.Mask")`,
        `      (net ${netNumber(pad.net)} "${pad.net}") (zone_connect 2))`,
      );
    }
    out.push('  )');
  }
  DRIVER_HOLES.forEach((h, i) => {
    out.push(
      `  (footprint "curso:furo" (layer "F.Cu") (tstamp ${uuid(`H${i}`)}) (at ${at(h.at)})`,
      `    (attr exclude_from_pos_files exclude_from_bom)`,
      `    (pad "" np_thru_hole circle (at 0 0) (size ${h.drill} ${h.drill}) (drill ${h.drill}) (layers "*.Cu" "*.Mask")))`,
    );
  });

  const line = (a: Point, b: Point, layer: string, width: number) =>
    out.push(
      `  (gr_line (start ${at(a)}) (end ${at(b)}) (stroke (width ${n(width)}) (type solid)) (layer "${layer}") (tstamp ${uuid(`${layer}${a}${b}`)}))`,
    );
  const arc = (a: Point, mid: Point, b: Point) =>
    out.push(
      `  (gr_arc (start ${at(a)}) (mid ${at(mid)}) (end ${at(b)}) (stroke (width 0.1) (type solid)) (layer "Edge.Cuts") (tstamp ${uuid(`arc${a}${b}`)}))`,
    );
  // Outline: straight sides and 2 mm corners.
  const { width: W, height: H } = DRIVER_BOARD;
  const r = 2;
  const k = r * (1 - Math.SQRT1_2);
  line([r, 0], [W - r, 0], 'Edge.Cuts', 0.1);
  arc([W - r, 0], [W - k, k], [W, r]);
  line([W, r], [W, H - r], 'Edge.Cuts', 0.1);
  arc([W, H - r], [W - k, H - k], [W - r, H]);
  line([W - r, H], [r, H], 'Edge.Cuts', 0.1);
  arc([r, H], [k, H - k], [0, H - r]);
  line([0, H - r], [0, r], 'Edge.Cuts', 0.1);
  arc([0, r], [k, k], [r, 0]);
  // Slots (horizontal).
  for (const s of DRIVER_SLOTS) {
    const h = s.width / 2;
    const [x1, y] = s.from;
    const x2 = s.to[0];
    line([x1, y - h], [x2, y - h], 'Edge.Cuts', 0.1);
    arc([x2, y - h], [x2 + h, y], [x2, y + h]);
    line([x2, y + h], [x1, y + h], 'Edge.Cuts', 0.1);
    arc([x1, y + h], [x1 - h, y], [x1, y - h]);
  }
  for (const s of driverSilk())
    s.points.slice(1).forEach((p, i) => {
      if (p[0] !== s.points[i]![0] || p[1] !== s.points[i]![1])
        line(s.points[i]!, p, 'F.SilkS', s.width);
    });

  for (const t of REFERENCE_TRACKS)
    t.points.slice(1).forEach((p, i) => {
      out.push(
        `  (segment (start ${at(t.points[i]!)}) (end ${at(p)}) (width ${t.width}) (layer "F.Cu") (net ${netNumber(t.net)}) (tstamp ${uuid(`seg${t.net}${i}${p}`)}))`,
      );
    });
  out.push(
    `  (zone (net ${netNumber('GND')}) (net_name "GND") (layer "B.Cu") (tstamp ${uuid('zone')}) (hatch edge 0.5)`,
    `    (connect_pads yes (clearance ${PLANE_GAP}))`,
    `    (min_thickness 0.25)`,
    `    (fill yes (thermal_gap 0.5) (thermal_bridge_width 0.5))`,
    `    (polygon (pts ${GROUND_PLANE.map((p) => `(xy ${at(p)})`).join(' ')})))`,
    ')',
    '',
  );
  return out.join('\n');
}

/* ---------------------------------------------------------- schematic -- */

interface Symbol {
  name: string;
  prefix: string;
  /** Pin number → position relative to the symbol (mm, y up) and side. */
  pins: { number: string; name: string; x: number; y: number }[];
}

const two = (name: string, prefix: string, names: [string, string]): Symbol => ({
  name,
  prefix,
  pins: [
    { number: '1', name: names[0], x: -7.62, y: 0 },
    { number: '2', name: names[1], x: 7.62, y: 0 },
  ],
});

const SYMBOLS: Record<string, Symbol> = {
  R: two('R', 'R', ['1', '2']),
  C: two('C_Polarizado', 'C', ['+', '-']),
  LED: two('LED', 'LD', ['A', 'K']),
  D: two('Diodo', 'D', ['K', 'A']),
  Q: {
    name: 'NPN_CBE',
    prefix: 'Q',
    pins: [
      { number: '1', name: 'C', x: 7.62, y: 2.54 },
      { number: '2', name: 'B', x: -7.62, y: 0 },
      { number: '3', name: 'E', x: 7.62, y: -2.54 },
    ],
  },
  K: {
    name: 'Rele_SPDT',
    prefix: 'K',
    pins: [
      { number: '1', name: 'A1', x: -7.62, y: 2.54 },
      { number: '2', name: 'A2', x: -7.62, y: -2.54 },
      { number: '3', name: 'COM', x: 7.62, y: 0 },
      { number: '4', name: 'NA', x: 7.62, y: 2.54 },
      { number: '5', name: 'NF', x: 7.62, y: -2.54 },
    ],
  },
  J: {
    name: 'Borne_3',
    prefix: 'J',
    pins: [
      { number: '1', name: '1', x: 7.62, y: 2.54 },
      { number: '2', name: '2', x: 7.62, y: 0 },
      { number: '3', name: '3', x: 7.62, y: -2.54 },
    ],
  },
};

const symbolOf: Record<string, keyof typeof SYMBOLS> = {
  J1: 'J',
  C1: 'C',
  R1: 'R',
  R2: 'R',
  LD1: 'LED',
  Q1: 'Q',
  D1: 'D',
  K1: 'K',
  J2: 'J',
};

/** Where each symbol sits on the sheet (mm, multiples of 1,27). */
const PLACE: Record<string, Point> = {
  J1: [38.1, 76.2],
  C1: [76.2, 50.8],
  R1: [76.2, 76.2],
  Q1: [116.84, 76.2],
  R2: [76.2, 101.6],
  LD1: [116.84, 101.6],
  D1: [116.84, 50.8],
  K1: [167.64, 63.5],
  J2: [208.28, 63.5],
};

function symbolDefinition(s: Symbol): string {
  const pins = s.pins
    .map(
      (p) =>
        `      (pin passive line (at ${p.x} ${p.y} ${p.x < 0 ? 0 : 180}) (length 2.54) (name "${p.name}") (number "${p.number}"))`,
    )
    .join('\n');
  return [
    `    (symbol "curso:${s.name}" (in_bom yes) (on_board yes)`,
    `      (property "Reference" "${s.prefix}" (at 0 7.62 0))`,
    `      (property "Value" "${s.name}" (at 0 -7.62 0))`,
    `      (symbol "${s.name}_0_1" (rectangle (start -5.08 5.08) (end 5.08 -5.08) (stroke (width 0.254) (type default)) (fill (type background))))`,
    `      (symbol "${s.name}_1_1"`,
    pins,
    '      )',
    '    )',
  ].join('\n');
}

export function kicadSchematic(): string {
  const root = uuid('sheet');
  const out: string[] = [
    '(kicad_sch (version 20230121) (generator eeschema)',
    `  (uuid ${root})`,
    '  (paper "A4")',
    '  (title_block (title "Modulo de rele 5 V") (comment 1 "Curso de Eletronica, modulo 24"))',
    '  (lib_symbols',
    ...Object.values(SYMBOLS).map(symbolDefinition),
    '  )',
  ];
  for (const part of DRIVER_PARTS) {
    const s = SYMBOLS[symbolOf[part.ref]!]!;
    const [x, y] = PLACE[part.ref]!;
    out.push(
      `  (symbol (lib_id "curso:${s.name}") (at ${x} ${y} 0) (unit 1) (in_bom yes) (on_board yes)`,
      `    (uuid ${uuid(`sym${part.ref}`)})`,
      `    (property "Reference" "${part.ref}" (at ${x} ${n(y - 7.62)} 0))`,
      `    (property "Value" "${VALUES[part.ref]}" (at ${x} ${n(y + 7.62)} 0))`,
      `    (property "Footprint" "curso:${part.ref}" (at ${x} ${y} 0) (effects hide))`,
      ...s.pins.map((p) => `    (pin "${p.number}" (uuid ${uuid(`pin${part.ref}${p.number}`)}))`),
      `    (instances (project "${KICAD_NAME}" (path "/${root}" (reference "${part.ref}") (unit 1)))))`,
    );
    for (const pin of s.pins) {
      const net = DRIVER_PADS.find((p) => p.id === `${part.ref}.${pin.number}`)!.net;
      const px = n(x + pin.x);
      const py = n(y - pin.y);
      out.push(
        `  (global_label "${net}" (shape passive) (at ${px} ${py} ${pin.x < 0 ? 180 : 0}) (effects (font (size 1.27 1.27)) (justify ${pin.x < 0 ? 'right' : 'left'})) (uuid ${uuid(`label${part.ref}${pin.number}`)}))`,
      );
    }
  }
  out.push('  (sheet_instances (path "/" (page "1")))', ')', '');
  return out.join('\n');
}

export function kicadProject(): string {
  const netClass = (name: string, width: number, clearance: number) => ({
    name,
    track_width: width,
    clearance,
  });
  return `${JSON.stringify(
    {
      meta: { filename: `${KICAD_NAME}.kicad_pro`, version: 1 },
      board: {
        design_settings: {
          rules: { min_clearance: RULES.clearance, min_copper_edge_clearance: RULES.edge },
        },
      },
      net_settings: {
        classes: [netClass('Default', 0.4, RULES.clearance)],
        meta: { version: 3 },
      },
    },
    null,
    2,
  )}\n`;
}

export const kicadFiles = (): Record<string, string> => ({
  [`${KICAD_NAME}.kicad_pro`]: kicadProject(),
  [`${KICAD_NAME}.kicad_sch`]: kicadSchematic(),
  [`${KICAD_NAME}.kicad_pcb`]: kicadPcb(),
});

/** The download of the lessons: one archive, so that no page links to a KiCad file. */
export const kicadZip = () =>
  zip(Object.entries(kicadFiles()).map(([name, content]) => ({ name, content })));
