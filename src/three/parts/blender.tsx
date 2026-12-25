/* eslint-disable react-hooks/refs -- React Three Fiber mutates three.js objects every frame; these React Compiler rules do not apply here (the compiler is not used). */
/**
 * Kitchen blender, 127 V and 600 W: base with the speed keys, clear jar with
 * lid and blades, and the universal motor hanging inside the base. The motor
 * is complete: two-pole laminated stator with its two field coils, 12-slot
 * wound rotor, commutator of 24 copper segments, two carbon brushes pushed by
 * springs, fan, two bearings and the drive coupling that turns the blades.
 * Sizes from common 70 × 25 motors (stator 76 × 64 × 29 mm, rotor Ø 39,4 mm,
 * commutator Ø 22 mm, shaft Ø 8 mm, brushes 6 × 8 mm); no brand.
 *
 * The motor axis is Y. The cut goes through both poles and both brushes; the
 * rotor, the brushes and the springs stay whole. In the exploded view the
 * motor leaves the base to the side and comes apart along its shaft.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import {
  BoxGeometry,
  CylinderGeometry,
  Path,
  Shape,
  type BufferGeometry,
  type Group,
  type MeshPhysicalMaterialParameters,
} from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import { Anchor, Explode } from '../core/view';
import { emission, GlowSprite } from '../fx/glow';
import { Sparks } from '../fx/Sparks';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, getNoiseTexture, useCanvasTexture } from '../materials/textures';
import { smoothPath, tube } from '../shapes/geometry';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { corrugatedHose, laminations } from './_appliance-a';
import {
  extrudeUp,
  HelixCurve,
  mergeAll,
  roundedBox,
  roundedRectShape,
  roundedRectSweep,
} from './_em-geometry';
import { Decal, useSmooth } from './_em-kit';
import { ballBearingGeometry } from './_machine-shared';
import {
  arc,
  deg,
  extrudeY,
  polar,
  polygon,
  ringSector,
  teethOutline,
  toothCoil,
  type Pt,
} from './_motor-geometry';
import { lathe, useGeometrySet, useTurnsTexture } from './_power-shared';

export interface BlenderProps {
  /** Shaft speed (rpm). */
  rpm?: number;
  /** Sparking between brushes and commutator: 0 to 1. */
  sparks?: number;
  /** Remaining length of the carbon brushes: 1 (new) to 0 (worn out). */
  brush?: number;
  /** Key pressed: 0 (off) to 3. */
  speed?: number;
  /** The whole blender, or only its motor. */
  show?: 'completo' | 'motor';
}

const TAU = Math.PI * 2;

// Motor heights (mm, in the base).
const STACK_Y = 62;
const SHEETS = 18;
const PITCH = 1.6;
const STACK_TOP = STACK_Y + SHEETS * PITCH;
const STACK_MID = (STACK_Y + STACK_TOP) / 2;
const ROTOR_R = 19.7;
const SLOTS = 12;
const COMM_R = 11;
const COMM_Y0 = 37;
const COMM_Y1 = 52;
const SEGMENTS = 24;
const BRUSH_Y = 44.5;
const HOLDER_END = 38;
/** Corners where the brackets are bolted to the stator. */
const BOLTS: Pt[] = [
  [33.4, 27.6],
  [-33.4, 27.6],
  [33.4, -27.6],
  [-33.4, -27.6],
];
const brushLength = (left: number) => 3.5 + 13.5 * left;

const clamp = (v: unknown, min: number, max: number) =>
  Math.min(Math.max(Number(v) || 0, min), max);

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    rpm: clamp(p.rpm, 0, 18000),
    sparks: clamp(p.sparks, 0, 1),
    brush: clamp(p.brush, 0, 1),
    speed: Math.round(clamp(p.speed, 0, 3)),
    motorOnly: p.show === 'motor',
  };
};

export const meta: PartMeta = {
  id: 'blender',
  label: 'Liquidificador',
  category: 'saidas',
  summary:
    'Liquidificador aberto peça por peça: copo, lâminas, acoplamento e o motor universal, com estator, rotor bobinado, comutador e escovas de carvão.',
  defaults: { rpm: 0, sparks: 0, brush: 1, speed: 0, show: 'completo' },
  controls: {
    rpm: { kind: 'number', label: 'Rotação', min: 0, max: 18000, step: 500, unit: 'rpm' },
    speed: {
      kind: 'select',
      label: 'Tecla',
      options: [
        { value: 0, label: 'Desligado' },
        { value: 1, label: '1' },
        { value: 2, label: '2' },
        { value: 3, label: '3' },
      ],
    },
    sparks: { kind: 'number', label: 'Faíscas no comutador', min: 0, max: 1, step: 0.05 },
    brush: { kind: 'number', label: 'Escova restante', min: 0, max: 1, step: 0.05 },
    show: {
      kind: 'select',
      label: 'Mostrar',
      options: [
        { value: 'completo', label: 'Liquidificador completo' },
        { value: 'motor', label: 'Só o motor' },
      ],
    },
  },
  annotations: (props) => {
    const p = resolve(props);
    const notes: PartAnnotation[] = [
      { at: [0, 0, 0], anchor: 'laminas', text: 'Lâminas: giram com o eixo do motor' },
      {
        at: [0, 0, 0],
        anchor: 'acoplamento',
        text: 'Acoplamento: leva o giro do motor até as lâminas',
      },
      { at: [0, 0, 0], anchor: 'campo', text: 'Bobinas de campo, no estator' },
      { at: [0, 0, 0], anchor: 'rotor', text: 'Rotor bobinado, em série com o campo' },
      { at: [0, 0, 0], anchor: 'comutador', text: 'Comutador: lâminas de cobre isoladas entre si' },
      {
        at: [0, 0, 0],
        anchor: 'escova',
        text:
          p.brush < 0.25
            ? 'Escova gasta: a mola quase não aperta mais'
            : 'Escova de carvão, empurrada pela mola',
      },
      { at: [0, 0, 0], anchor: 'ventoinha', text: 'Ventoinha: resfria o motor' },
      { at: [0, 0, 0], anchor: 'teclas', text: 'Teclas de velocidade' },
    ];
    return p.motorOnly
      ? notes.filter((n) => !['laminas', 'teclas'].includes(n.anchor ?? ''))
      : notes;
  },
  explode: true,
  cutaway: true,
  describe: (props) => {
    const p = resolve(props);
    const motion =
      p.rpm > 1 ? `girando a ${formatNumber(Math.round(p.rpm))} rpm` : 'com o motor parado';
    const wear =
      p.brush < 0.25 ? 'escovas gastas' : p.brush < 0.7 ? 'escovas pela metade' : 'escovas novas';
    const arcs =
      p.sparks > 0.5
        ? ' e muitas faíscas no comutador'
        : p.sparks > 0.02
          ? ' e pequenas faíscas no comutador'
          : '';
    if (p.motorOnly)
      return `Motor universal de liquidificador, ${motion}: estator com duas bobinas de campo, rotor bobinado, comutador e duas escovas de carvão; ${wear}${arcs}.`;
    return `Liquidificador ${p.speed === 0 ? 'desligado' : `na velocidade ${p.speed}`}, ${motion}, com ${wear}${arcs}.`;
  },
  view: [0.62, 0.42, 1.25],
  stage: { margin: 1.1 },
  animated: (props) => {
    const p = resolve(props);
    return p.rpm > 1 || p.sparks > 0.02;
  },
};

/** Two-pole lamination: poles on ±X, windows for the field coils beside them. */
function statorShape(): Shape {
  const shape = roundedRectShape(76, 64, 9);
  const tip = deg(58);
  const right: Pt[] = [
    ...arc(20.6, -tip, tip, 14),
    polar(23.2, tip),
    [22.8, 12.2],
    [30, 12.2],
    [30, 26],
  ];
  const left: Pt[] = [[-30, 26], [-30, 12.2], [-22.8, 12.2], polar(23.2, Math.PI - tip)];
  const bottomLeft: Pt[] = [
    polar(23.2, Math.PI + tip),
    [-22.8, -12.2],
    [-30, -12.2],
    [-30, -26],
    [30, -26],
    [30, -12.2],
    [22.8, -12.2],
    polar(23.2, -tip),
  ];
  const outline = [
    ...right,
    ...left,
    ...arc(20.6, Math.PI - tip, Math.PI + tip, 14),
    ...bottomLeft,
  ];
  shape.holes.push(polygon(new Path(), outline.reverse()));
  return shape;
}

/** Rotor lamination: T-shaped teeth with the slots of the winding between them. */
function rotorShape(): Shape {
  const pitch = TAU / SLOTS;
  const points: Pt[] = [];
  for (let i = 0; i < SLOTS; i++) {
    const c = i * pitch;
    points.push(polar(10.5, c - pitch * 0.3), polar(16.6, c - pitch * 0.2));
    points.push(...arc(ROTOR_R, c - pitch * 0.41, c + pitch * 0.41, 4));
    points.push(polar(16.6, c + pitch * 0.2), polar(10.5, c + pitch * 0.3));
  }
  return polygon(new Shape(), points);
}

/** Bundles of wire that cross from one slot to the opposite one, at one end of the rotor. */
function endTurns(y: number, dir: 1 | -1, height: number): BufferGeometry[] {
  const list: BufferGeometry[] = [];
  for (let i = 0; i < SLOTS; i++)
    for (let j = 0; j < 3; j++) {
      const a = ((i + 0.5) * TAU) / SLOTS;
      const span = (5 * TAU) / SLOTS;
      const points: Vec3[] = [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1].map((t) => {
        const b = a + span * t;
        const k = Math.sin(Math.PI * t);
        const r = 16.2 - j * 1.5 - 4.2 * k ** 0.8 + (i % 2) * 0.5 * k;
        const rise = (height - 1.4 - j * 1.6 + ((i % 3) - 1) * 0.5) * k ** 0.55;
        return [r * Math.cos(b), y + dir * (rise - 1), -r * Math.sin(b)];
      });
      list.push(tube(smoothPath(points, 0.5), 1.05, { radial: 5, segments: 10 }));
    }
  return list;
}

/** Square channel of a brush holder on +X, open in a slot towards ±Z. */
function holderGeometry(): BufferGeometry {
  const x0 = COMM_R + 2.2;
  const l = HOLDER_END - x0;
  const x = x0 + l / 2;
  const wall = (w: number, h: number, y: number, z: number) =>
    new BoxGeometry(l, h, w).translate(x, BRUSH_Y + y, z);
  const list = [wall(8.6, 0.8, 4.7, 0), wall(8.6, 0.8, -4.7, 0)];
  for (const z of [3.9, -3.9]) list.push(wall(0.8, 2, 3.4, z), wall(0.8, 2, -3.4, z));
  return mergeAll(list);
}

function bladeAssembly(): BufferGeometry {
  // Outline of one wing, pointing to +X, sharpened to a tip.
  const wing = () => {
    const s = polygon(new Shape(), [
      [0, -4.6],
      [20, -3.4],
      [27, 1.5],
      [25, 3.6],
      [0, 4.6],
    ]);
    return extrudeUp(s, 1.4, 0.35, { bevelSegments: 1 });
  };
  const list: BufferGeometry[] = [];
  ([0, 1, 2, 3] as const).forEach((i) => {
    const up = i % 2 === 0;
    const tab = roundedBox(12, 1.4, 9, 1, 0.2).translate(5, 0, 0);
    const g = wing()
      .rotateZ(up ? 0.72 : -0.3)
      .translate(10, 0, 0);
    for (const part of [tab, g])
      list.push(part.rotateY((i * Math.PI) / 2 + (up ? 0 : 0.12)).translate(0, up ? 187 : 185, 0));
  });
  return mergeAll(list);
}

export default function Blender(props: BlenderProps) {
  const p = resolve(props as PartProps);
  const reduced = useReducedMotion();
  const noise = getNoiseTexture();
  const turns = useTurnsTexture('color');
  const turnsBump = useTurnsTexture('bump');
  const spinning = useRef<(Group | null)[]>([]);
  const keys = useRef<(Group | null)[]>([]);
  const arcs = useRef<(Group | null)[]>([]);

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05);
    if (p.rpm > 1) {
      // Slow enough for the 24 segments not to strobe at 60 frames per second.
      const rps = reduced ? 0.12 : 0.3 + 0.9 * (p.rpm / 18000);
      const turn = TAU * rps * step;
      spinning.current.forEach((g) => {
        if (g) g.rotation.y += turn;
      });
    }
    if (p.sparks > 0.02 && !reduced)
      arcs.current.forEach((g) => {
        if (!g) return;
        g.rotation.x = (Math.floor(Math.random() * 4) * Math.PI) / 2;
        g.scale.setScalar(0.6 + Math.random() * 0.7);
      });
  });
  useSmooth(
    [0, 1, 2, 3].map((k) => (k === p.speed ? 1 : 0)),
    (down) => down.forEach((d, k) => keys.current[k]?.position.setZ(-3.2 * d)),
  );
  const spin = (k: number) => (g: Group | null) => {
    spinning.current[k] = g;
  };

  const motor = useGeometrySet(() => {
    const coil = (angle: number) =>
      toothCoil({
        width: 25,
        length: SHEETS * PITCH + 3,
        build: 8.6,
        r0: 23.4,
        r1: 29.6,
        angle,
        y: STACK_MID,
        wire: 0.55,
      });
    const pitch = TAU / SEGMENTS;
    const segments = Array.from({ length: SEGMENTS }, (_, i) =>
      mergeAll([
        ringSector(8, COMM_R, i * pitch, pitch * 0.84, COMM_Y0, COMM_Y1 - 2.4, 2),
        // Riser where the ends of the coils are welded.
        ringSector(8, COMM_R + 1.7, i * pitch, pitch * 0.7, COMM_Y1 - 2.4, COMM_Y1, 2),
      ]),
    );
    const leads = Array.from({ length: SLOTS }, (_, i) => {
      const a = i * 2 * pitch;
      const b = a + deg(24);
      return tube(
        smoothPath(
          [
            [(COMM_R + 1.2) * Math.cos(a), COMM_Y1 - 1, -(COMM_R + 1.2) * Math.sin(a)],
            [13.4 * Math.cos(a + 0.12), COMM_Y1 + 2, -13.4 * Math.sin(a + 0.12)],
            [14 * Math.cos(b), STACK_Y - 4, -14 * Math.sin(b)],
          ],
          0.5,
        ),
        0.55,
        { radial: 5, segments: 8 },
      );
    });
    const fanBlades = Array.from({ length: 11 }, (_, i) =>
      new BoxGeometry(17, 9, 1.3)
        .rotateX(0.75)
        .translate(20.5, 17, 0)
        .rotateY((i * TAU) / 11),
    );
    const bracketPlate = () => roundedRectShape(78, 34, 12);
    const post = (y0: number, y1: number, r = 2.3) =>
      BOLTS.map(([x, z]) => new CylinderGeometry(r, r, y1 - y0, 16).translate(x, (y0 + y1) / 2, z));
    // Arms from the central plate to the four posts.
    const arms = (y: number) =>
      BOLTS.map(([x, z]) => roundedBox(11, 3, 20, 4, 0.5).translate(x, y, z * 0.72));
    const cup = (y: number, dir: 1 | -1) =>
      lathe(
        dir > 0
          ? [
              [10.9, y],
              [14, y],
              [14, y + 9],
              [12.5, y + 10.5],
              [5, y + 10.5],
              [5, y + 8.6],
              [10.9, y + 8.6],
              [10.9, y],
            ]
          : [
              [5, y - 10.5],
              [12.5, y - 10.5],
              [14, y - 9],
              [14, y],
              [10.9, y],
              [10.9, y - 8.6],
              [5, y - 8.6],
              [5, y - 10.5],
            ],
        40,
      );
    const plateWithHole = (y: number) => {
      const s = bracketPlate();
      s.holes.push(polygon(new Path(), arc(10.9, 0, TAU, 32).slice(0, -1).reverse()));
      return extrudeUp(s, 3, 0.6, { bevelSegments: 1 }).translate(0, y, 0);
    };
    return {
      stator: laminations(statorShape(), STACK_Y, SHEETS, PITCH),
      coils: mergeAll([coil(0), coil(Math.PI)]),
      // Insulating paper between the coils and the poles.
      paper: mergeAll(
        [0, Math.PI].map((angle) =>
          toothCoil({
            width: 24.4,
            length: SHEETS * PITCH + 1.4,
            build: 9.4,
            r0: 22.9,
            r1: 23.1,
            angle,
            y: STACK_MID,
          }),
        ),
      ),
      rotor: laminations(rotorShape(), STACK_Y, SHEETS, PITCH),
      winding: mergeAll([
        new CylinderGeometry(15.8, 15.8, SHEETS * PITCH + 1, 48).translate(0, STACK_MID, 0),
        ...endTurns(STACK_TOP, 1, 10),
        ...endTurns(STACK_Y, -1, 9),
        ...leads,
      ]),
      commutator: mergeAll(segments),
      insulation: lathe(
        [
          [4, COMM_Y0 - 1.2],
          [9.6, COMM_Y0 - 1.2],
          [10.6, COMM_Y0 - 0.2],
          [10.6, COMM_Y1 - 0.3],
          [9, COMM_Y1 + 1],
          [4, COMM_Y1 + 1],
        ],
        40,
      ),
      shaft: lathe(
        [
          [0, 9],
          [3.4, 9],
          [4, 10],
          [4, 137],
          [3.4, 138],
          [0, 138],
        ],
        28,
      ),
      fan: mergeAll([
        ...fanBlades,
        lathe(
          [
            [4, 11],
            [10, 11],
            [12.5, 13.5],
            [12.5, 21],
            [11, 23],
            [4, 23],
          ],
          40,
        ),
        lathe(
          [
            [28, 13],
            [30.5, 13],
            [30.5, 21],
            [28.6, 21],
            [28, 13],
          ],
          56,
        ),
      ]),
      lower: mergeAll([
        plateWithHole(27),
        ...arms(27),
        ...post(29, STACK_Y),
        cup(31.5, -1).translate(0, 4, 0),
      ]),
      upper: mergeAll([plateWithHole(107), ...arms(107), ...post(STACK_TOP, 108), cup(106, 1)]),
      bolts: mergeAll(
        BOLTS.map(([x, z]) => new CylinderGeometry(3.6, 3.6, 2.4, 6).translate(x, 111, z)),
      ),
      lowBearing: ballBearingGeometry(8, 21.6, 7).translate(0, 31, 0),
      topBearing: ballBearingGeometry(8, 21.6, 7).translate(0, 110.4, 0),
      holders: mergeAll([holderGeometry(), holderGeometry().rotateY(Math.PI)]),
      blocks: mergeAll(
        [1, -1].flatMap((s) => [roundedBox(17, 8.8, 15, 2, 0.6).translate(s * 26.5, 30, 0)]),
      ),
      cap: roundedBox(3.4, 13, 13, 1.4, 0.5).translate(HOLDER_END + 1.5, BRUSH_Y - 6.5, 0),
      wires: mergeAll(
        [1, -1].map((s) =>
          tube(
            smoothPath(
              [
                [s * (HOLDER_END + 2), BRUSH_Y + 3, 0],
                [s * (HOLDER_END + 7), BRUSH_Y + 7, 3],
                [s * (HOLDER_END + 3), BRUSH_Y + 11, 9],
                [s * 28, BRUSH_Y + 10, 12],
              ],
              0.5,
            ),
            1.2,
            { radial: 8, segments: 24 },
          ),
        ),
      ),
      driver: mergeAll([
        extrudeY(
          polygon(new Shape(), teethOutline(6, 14, 9.4, { top: 0.36, base: 0.56 })),
          139,
          149,
          {
            bevel: 1,
          },
        ),
        lathe(
          [
            [0, 134],
            [7, 134],
            [8, 135],
            [8, 141],
            [0, 141],
          ],
          32,
        ),
      ]),
    };
  }, []);

  const length = brushLength(p.brush);
  const carbon = useGeometrySet(() => {
    const block = extrudeY(
      polygon(new Shape(), [
        ...arc(COMM_R + 0.05, deg(-16), deg(16), 6),
        [COMM_R + length, 3.05],
        [COMM_R + length, -3.05],
      ]),
      BRUSH_Y - 4,
      BRUSH_Y + 4,
    );
    const free = HOLDER_END - COMM_R - length;
    const spring = tube(new HelixCurve(2.5, free, 7), 0.42, { radial: 6, segments: 120 });
    spring.rotateZ(-Math.PI / 2).translate(COMM_R + length, BRUSH_Y, 0);
    return { block, spring };
  }, [length]);

  const shell = useGeometrySet(() => {
    const wall = 3;
    const outer: Pt[] = [
      [-2, 6],
      [0, 8],
      [1, 14],
      [0, 30],
      [-3, 50],
      [-13, 95],
      [-22, 118],
      [-31, 130],
      [-37, 134.5],
      [-43, 136],
    ];
    const inner = outer
      .slice(1)
      .map(([o, y], i, all) => [o - wall, i > all.length - 4 ? y - wall : y] as Pt)
      .reverse();
    const jarOuter: Pt[] = [
      [0, 172],
      [44, 172],
      [46.4, 174],
      [47, 180],
      [61, 330],
      [62.6, 334],
    ];
    const jar = lathe([...jarOuter, [60, 334], [58.4, 330], [44.6, 181], [42, 177], [0, 176]], 72);
    // Pouring lip on the left of the rim.
    const position = jar.attributes.position!;
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
      const a = Math.atan2(z, -x);
      const k = Math.max((y - 296) / 38, 0) ** 2 * Math.exp(-((a / 0.3) ** 2));
      position.setX(i, x - 13 * k);
    }
    jar.computeVertexNormals();
    const handle = tube(
      smoothPath(
        [
          [54, 316, 0],
          [78, 318, 0],
          [96, 304, 0],
          [97, 262, 0],
          [90, 222, 0],
          [74, 204, 0],
          [48, 208, 0],
        ],
        0.5,
      ),
      8,
      { radial: 20, segments: 70 },
    ).scale(1, 1, 1.35);
    const lid = lathe(
      [
        [0, 326],
        [56, 326],
        [57.5, 328],
        [58.6, 335],
        [65.5, 335],
        [66.5, 337],
        [66.5, 344],
        [63, 348],
        [30, 351],
        [28, 353],
        [28, 356],
        [0, 356],
      ],
      80,
    );
    return {
      body: roundedRectSweep(170, 170, 50, [...outer, ...inner, [-2 - wall, 6], [-2, 6]], 12),
      seat: lathe(
        [
          [17, 131],
          [52, 131],
          [60, 133],
          [60, 139],
          [57.5, 141.5],
          [54.5, 141.5],
          [53.5, 137.5],
          [17, 137.5],
          [17, 131],
        ],
        72,
      ),
      floor: roundedRectSweep(166, 166, 48, [[-84, 5], [0, 5], null, [0, 8], null, [-84, 8]], 12),
      rubber: mergeAll([
        ...[
          [58, 58],
          [-58, 58],
          [58, -58],
          [-58, -58],
        ].map(([x, z]) =>
          lathe(
            [
              [0, 0],
              [9, 0],
              [10, 1],
              [8.5, 6],
              [0, 6],
            ],
            24,
          ).translate(x!, 0, z!),
        ),
        // Soft mounts under the motor.
        ...BOLTS.map(([x, z]) =>
          lathe(
            [
              [0, 7],
              [6, 7],
              [4.6, 12],
              [4.6, 21],
              [6, 26.8],
              [0, 26.8],
            ],
            20,
          ).translate(x, 0, z),
        ),
      ]),
      panel: roundedBox(88, 4, 34, 8, 1.2).rotateX(Math.PI / 2),
      key: roundedBox(17, 9, 21, 4, 1.6).rotateX(Math.PI / 2),
      switches: roundedBox(76, 20, 14, 2, 1),
      jar,
      handle,
      lid,
      stopper: lathe(
        [
          [0, 352],
          [23, 352],
          [23, 362],
          [27, 363],
          [28, 365],
          [28, 370],
          [25.5, 372.5],
          [0, 373],
        ],
        56,
      ),
      collar: lathe(
        [
          [49, 141.6],
          [53, 141.6],
          [54.5, 143],
          [54.5, 162],
          [50.5, 186],
          [47.8, 186],
          [47, 172],
          [47, 171.6],
          [9, 171.6],
          [9, 163],
          [48.5, 163],
          [49, 141.6],
        ],
        72,
      ),
      blades: bladeAssembly(),
      spindle: mergeAll([
        new CylinderGeometry(3, 3, 40, 24).translate(0, 170, 0),
        // Bushing nut inside the jar and the cap nut that holds the blades.
        new CylinderGeometry(9.5, 11, 5.5, 6).translate(0, 178.6, 0),
        lathe(
          [
            [0, 188.4],
            [5.6, 188.4],
            [5.6, 192],
            [3.6, 195],
            [0, 196],
          ],
          6,
        ),
      ]),
      // Driven half: a cup with six slots over the driver of the motor.
      driven: mergeAll([
        lathe(
          [
            [0, 151],
            [17, 151],
            [17.5, 152],
            [17.5, 158],
            [14, 161],
            [0, 161],
          ],
          48,
        ),
        ...Array.from({ length: 6 }, (_, i) =>
          ringSector(14.6, 17.5, (i * TAU) / 6 + TAU / 12, 0.62, 143.5, 151.5, 4),
        ),
      ]),
      cord: tube(
        smoothPath(
          [
            [0, 17, -76],
            [0, 16, -100],
            [14, 6, -124],
            [60, 3.2, -138],
            [120, 3.2, -118],
            [152, 3.2, -70],
          ],
          0.5,
        ),
        3.2,
        { radial: 10, segments: 80 },
      ),
      boot: corrugatedHose(
        [
          [0, 17, -80],
          [0, 17, -90],
          [0, 15.4, -102],
        ],
        5.2,
        4,
      ),
    };
  }, []);

  const print = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#f2f4f4';
      ['0', '1', '2', '3'].forEach((t, i) =>
        fitText(ctx, t, (w * (i + 0.5)) / 4, h / 2, w * 0.1, h * 0.86, {
          weight: 700,
          family: FONT_SANS,
        }),
      );
    },
    'liquidificador-teclas',
    { width: 512, height: 64, fonts: [`700 40px ${FONT_SANS}`] },
  );
  const marks = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#23424f';
      for (let i = 0; i < 10; i++) {
        const y = h * (0.95 - i * 0.1);
        const long = i % 2 === 1;
        ctx.fillRect(w * 0.06, y - 2, w * (long ? 0.34 : 0.2), 4);
        if (long)
          fitText(ctx, `${formatNumber((i + 1) * 150)} mL`, w * 0.7, y, w * 0.5, h * 0.06, {
            weight: 700,
            family: FONT_SANS,
          });
      }
    },
    'liquidificador-escala',
    { width: 256, height: 640, fonts: [`700 40px ${FONT_SANS}`] },
  );

  const accent = '#b8322c';
  const plastic: MeshPhysicalMaterialParameters = {
    color: '#eceeed',
    roughness: 0.3,
    metalness: 0,
    clearcoat: 0.4,
  };

  const motorNode = (
    <group>
      <Explode offset={[0, 165, 0]}>
        <mesh geometry={motor.stator}>
          <Material
            preset="siliconSteel"
            color="#8c9096"
            roughnessMap={noise}
            clip
            cutColor="#b3b7bc"
          />
        </mesh>
        <mesh geometry={motor.coils}>
          <Material
            preset="magnetWire"
            color="#ffffff"
            map={turns}
            bumpMap={turnsBump}
            bumpScale={0.6}
            clip
            cutColor="#c8703f"
          />
        </mesh>
        <mesh geometry={motor.paper}>
          <Material preset="paper" color="#e8dfc4" clip />
        </mesh>
        <Anchor name="campo" position={[27, STACK_TOP + 8, 4]} />
      </Explode>

      <Explode offset={[0, 62, 0]}>
        <group ref={spin(0)}>
          <mesh geometry={motor.rotor}>
            <Material preset="siliconSteel" color="#8c9096" roughnessMap={noise} />
          </mesh>
          <mesh geometry={motor.winding}>
            <Material preset="magnetWire" color="#b9602f" roughness={0.3} />
          </mesh>
          <mesh geometry={motor.commutator}>
            <Material
              preset="copper"
              color={p.sparks > 0.4 || p.brush < 0.2 ? '#a06a4c' : '#e09a70'}
              roughness={p.sparks > 0.4 ? 0.5 : 0.26}
            />
          </mesh>
          <mesh geometry={motor.insulation}>
            <Material preset="phenolic" color="#3b2a20" />
          </mesh>
          <mesh geometry={motor.shaft}>
            <Material preset="steel" color="#d0d3d6" roughness={0.18} />
          </mesh>
        </group>
        <Anchor name="rotor" position={[5, STACK_MID + 4, ROTOR_R]} />
        <Anchor name="comutador" position={[-3, COMM_Y0 + 4, COMM_R]} />
      </Explode>

      {/* Lower bracket with the brush holders. */}
      <Explode offset={[0, 14, 0]}>
        <mesh geometry={motor.lower}>
          <Material preset="aluminum" roughness={0.45} clip cutColor="#9da1a6" />
        </mesh>
        <mesh geometry={motor.lowBearing}>
          <Material preset="steel" roughness={0.22} clip />
        </mesh>
        <mesh geometry={motor.blocks}>
          <Material preset="pbtBlack" clip cutColor="#4a4c52" />
        </mesh>
        <mesh geometry={motor.holders}>
          <Material preset="brass" clip />
        </mesh>
        {([1, -1] as const).map((s) => (
          <group key={s} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
            <Explode offset={[38, 0, 0]}>
              <mesh geometry={carbon.block}>
                <Material color="#26272a" metalness={0.25} roughness={0.55} />
              </mesh>
              {s > 0 && <Anchor name="escova" position={[COMM_R + length * 0.6, BRUSH_Y, 4]} />}
            </Explode>
            <Explode offset={[48, 0, 0]}>
              <mesh geometry={carbon.spring}>
                <Material preset="steel" color="#cfd2d5" roughness={0.25} />
              </mesh>
            </Explode>
            <Explode offset={[62, 0, 0]}>
              <mesh geometry={motor.cap}>
                <Material preset="pbtBlack" clip cutColor="#4a4c52" />
              </mesh>
            </Explode>
          </group>
        ))}
        {p.sparks > 0.02 &&
          ([1, -1] as const).map((s) => (
            <group key={s} position={[s * (COMM_R + 0.4), BRUSH_Y, 0]}>
              <group
                ref={(g) => {
                  arcs.current[s > 0 ? 0 : 1] = g;
                }}
              >
                <mesh position={[0, 0, 3.4]}>
                  <octahedronGeometry args={[0.8 + p.sparks * 1.3, 0]} />
                  <Material color="#dff0ff" {...emission('#8fc4ff', 0.25 + p.sparks * 0.6)} />
                </mesh>
              </group>
              <GlowSprite
                color="#7db8ff"
                intensity={0.35 + p.sparks * 0.65}
                size={14 + p.sparks * 36}
                position={[0, 0, 6]}
                always
              />
              <Sparks
                position={[0, 0, 3.6]}
                rate={reduced ? 0 : 10 + p.sparks * 150}
                speed={90 + p.sparks * 160}
                direction={[s * 0.35, 0.35, 1]}
                spread={0.9}
                floor={-16}
                seed={s > 0 ? 5 : 17}
              />
            </group>
          ))}
      </Explode>
      <Explode offset={[0, 14, 0]}>
        <mesh geometry={motor.wires}>
          <Material preset="pvc" color="#c23a2e" />
        </mesh>
      </Explode>

      <group ref={spin(1)}>
        <mesh geometry={motor.fan}>
          <Material preset="nylonNatural" color="#e9e4d2" />
        </mesh>
      </group>
      <Anchor name="ventoinha" position={[18, 20, 22]} />

      <Explode offset={[0, 184, 0]}>
        <mesh geometry={motor.upper}>
          <Material preset="aluminum" roughness={0.45} clip cutColor="#9da1a6" />
        </mesh>
        <mesh geometry={motor.topBearing}>
          <Material preset="steel" roughness={0.22} clip />
        </mesh>
        <mesh geometry={motor.bolts}>
          <Material preset="nickel" clip />
        </mesh>
      </Explode>
      <Explode offset={[0, 178, 0]}>
        <group ref={spin(2)}>
          <mesh geometry={motor.driver}>
            <Material preset="absBlack" color="#2a2c30" roughness={0.6} />
          </mesh>
        </group>
        <Anchor name="acoplamento" position={[6, 145, 12]} />
      </Explode>
    </group>
  );

  if (p.motorOnly) return <group position={[0, -9, 0]}>{motorNode}</group>;

  return (
    <group>
      <mesh geometry={shell.floor}>
        <Material preset="absDark" clip cutColor="#565a60" />
      </mesh>
      <mesh geometry={shell.rubber}>
        <Material preset="rubber" color="#33363a" clip />
      </mesh>

      <Explode offset={[0, 34, 0]}>
        <mesh geometry={shell.body}>
          <Material {...plastic} clip cutColor="#b4babb" />
        </mesh>
        <mesh geometry={shell.seat}>
          <Material preset="absDark" color={accent} roughness={0.35} clip cutColor="#7c211d" />
        </mesh>
        {/* Panel on the slope of the front, with the piano keys. */}
        <group position={[0, 72, 76.4]} rotation={[-0.219, 0, 0]}>
          <mesh geometry={shell.panel}>
            <Material preset="absDark" color="#25292e" roughness={0.4} clip cutColor="#4a5058" />
          </mesh>
          <mesh geometry={shell.switches} position={[0, -10, -10]}>
            <Material preset="pbtBlack" clip />
          </mesh>
          {[0, 1, 2, 3].map((k) => (
            <group key={k} position={[-30 + k * 20, -3, 1.4]}>
              <group
                ref={(g) => {
                  keys.current[k] = g;
                }}
              >
                <mesh geometry={shell.key}>
                  <Material
                    preset="absGray"
                    color={k === 0 ? '#d9dcdd' : accent}
                    roughness={0.32}
                    clearcoat={0.4}
                    clip
                  />
                </mesh>
              </group>
            </group>
          ))}
          <Decal map={print} width={80} height={6.4} position={[0, 12.6, 4.15]} clip />
          <Anchor name="teclas" position={[30, -3, 12]} />
        </group>
      </Explode>
      <mesh geometry={shell.cord}>
        <Material preset="rubber" color="#3a3d42" roughness={0.75} />
      </mesh>
      <mesh geometry={shell.boot}>
        <Material preset="rubber" color="#2c2f33" />
      </mesh>

      <Explode offset={[205, 0, 30]}>{motorNode}</Explode>

      {/* Collar of the jar with the blades and the driven half of the coupling. */}
      <Explode offset={[0, 84, 0]}>
        <mesh geometry={shell.collar}>
          <Material preset="absDark" color={accent} roughness={0.35} clip cutColor="#7c211d" />
        </mesh>
        <group ref={spin(3)}>
          <mesh geometry={shell.blades}>
            <Material preset="chrome" color="#dfe2e5" roughness={0.16} />
          </mesh>
          <mesh geometry={shell.spindle}>
            <Material preset="nickel" roughness={0.22} />
          </mesh>
          <mesh geometry={shell.driven}>
            <Material preset="absBlack" color="#3b3e44" />
          </mesh>
        </group>
        <Anchor name="laminas" position={[20, 200, 8]} />
      </Explode>

      <Explode offset={[0, 150, 0]}>
        <mesh geometry={shell.jar}>
          <Material
            preset="polycarbonate"
            roughness={0.02}
            thickness={1.2}
            clip
            cutColor="#a9cdd8"
          />
        </mesh>
        <mesh geometry={shell.handle}>
          <Material preset="absDark" color={accent} roughness={0.32} clearcoat={0.4} />
        </mesh>
        <mesh position={[0, 256, 0]}>
          <cylinderGeometry args={[60.3, 48.5, 128, 24, 1, true, -0.62, 0.8]} />
          <Material map={marks} transparent depthWrite={false} roughness={0.6} clip thin />
        </mesh>
      </Explode>
      <Explode offset={[0, 178, 0]}>
        <mesh geometry={shell.lid}>
          <Material preset="absDark" color={accent} roughness={0.35} clip cutColor="#7c211d" />
        </mesh>
        <mesh geometry={shell.stopper}>
          <Material preset="absWhite" color="#eceeed" roughness={0.3} clip cutColor="#b4babb" />
        </mesh>
      </Explode>
    </group>
  );
}
