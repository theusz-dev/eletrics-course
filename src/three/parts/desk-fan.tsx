/**
 * Table fan, 30 cm, 127 V and 50 W, as sold in Brazil: weighted base with the
 * speed keys, column, oscillating head with the four-pole capacitor motor,
 * three blades and the wire guard. Exploded along the shaft: front guard,
 * blades, rear guard, motor (with the thermal fuse tied to the winding and
 * the capacitor beside it), gearbox of the oscillation and rear cover.
 * Sizes from typical fans (blades Ø 30 cm, shaft Ø 8 mm); no brand.
 *
 * The simulation drives `rpm`, `humming` (energized and stopped: the head
 * trembles), `blown` (thermal fuse), `speed` (key pressed) and `temperature`
 * of the winding, painted in false colour with `heatView`.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import {
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Path,
  Shape,
  TorusGeometry,
  type Group,
} from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, getNoiseTexture, useCanvasTexture } from '../materials/textures';
import { smoothPath, tube } from '../shapes/geometry';
import { useDisposable } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { mergeAll, roundedBox } from './_em-geometry';
import { Decal, useSmooth } from './_em-kit';
import { heatColor } from './_heat-color';
import { visualRps } from './_machine-shared';
import { arc, polygon, spurGear, toothCoil, type Pt } from './_motor-geometry';
import { lathe } from './_power-shared';

export interface DeskFanProps {
  /** Blade speed (rpm). */
  rpm?: number;
  /** Energized with the rotor stopped. */
  humming?: boolean;
  /** Thermal fuse in the winding open. */
  blown?: boolean;
  /** Key pressed: 0 (off) to 3. */
  speed?: number;
  /** The head swings from side to side while the blades turn. */
  oscillate?: boolean;
  /** Winding temperature (°C). */
  temperature?: number;
  /** False-colour heat on the winding. */
  heatView?: boolean;
  /** The whole fan, or only its motor (without base, blades and guard). */
  show?: 'completo' | 'motor';
}

const HEAD_Y = 330;
const BLADE_R = 148;
const GUARD_R = 172;
const TEETH = 8;
const STATOR_R = 41;
const BORE_R = 22;
const STACK = 24;
const TAU = Math.PI * 2;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    rpm: Math.max(0, Number(p.rpm) || 0),
    humming: p.humming === true,
    blown: p.blown === true,
    speed: Math.min(Math.max(Math.round(Number(p.speed) || 0), 0), 3),
    oscillate: p.oscillate === true,
    temperature: Number(p.temperature) || 0,
    heatView: p.heatView === true,
    motorOnly: p.show === 'motor',
  };
};

export const meta: PartMeta = {
  id: 'desk-fan',
  label: 'Ventilador de mesa',
  category: 'saidas',
  summary:
    'Ventilador de mesa de 30 cm aberto peça por peça: grade, hélice, motor com capacitor, fusível térmico no enrolamento, buchas e caixa de engrenagens da oscilação.',
  defaults: {
    rpm: 0,
    humming: false,
    blown: false,
    speed: 0,
    oscillate: false,
    temperature: 25,
    heatView: false,
    show: 'completo',
  },
  controls: {
    rpm: { kind: 'number', label: 'Rotação', min: 0, max: 1700, step: 50, unit: 'rpm' },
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
    oscillate: { kind: 'toggle', label: 'Oscilação' },
    humming: { kind: 'toggle', label: 'Zumbindo (energizado e parado)' },
    blown: { kind: 'toggle', label: 'Fusível térmico aberto' },
    temperature: {
      kind: 'number',
      label: 'Temperatura do enrolamento',
      min: 25,
      max: 140,
      step: 5,
      unit: '°C',
    },
    heatView: { kind: 'toggle', label: 'Mostrar o calor em cores' },
    show: {
      kind: 'select',
      label: 'Mostrar',
      options: [
        { value: 'completo', label: 'Ventilador completo' },
        { value: 'motor', label: 'Só o motor' },
      ],
    },
  },
  annotations: (props) => {
    const p = resolve(props);
    const notes: PartAnnotation[] = [
      { at: [0, 0, 0], anchor: 'grade', text: 'Grade: só sai com o plugue fora da tomada' },
      { at: [0, 0, 0], anchor: 'helice', text: 'Hélice: encaixa no eixo e trava com a porca' },
      {
        at: [0, 0, 0],
        anchor: 'bucha',
        text: 'Bucha: onde o eixo gira; seca ou suja, prende o motor',
        exploded: true,
      },
      {
        at: [0, 0, 0],
        anchor: 'enrolamento',
        text: 'Enrolamentos do estator: dois, ligados ao capacitor',
        exploded: true,
      },
      {
        at: [0, 0, 0],
        anchor: 'fusivel',
        text: p.blown
          ? 'Fusível térmico aberto: o motor não recebe mais corrente'
          : 'Fusível térmico amarrado ao enrolamento',
        exploded: true,
      },
      { at: [0, 0, 0], anchor: 'capacitor', text: 'Capacitor do motor', exploded: true },
      {
        at: [0, 0, 0],
        anchor: 'engrenagens',
        text: 'Caixa de engrenagens: faz a cabeça oscilar',
        exploded: true,
      },
      { at: [0, 0, 0], anchor: 'teclas', text: 'Teclas de velocidade' },
    ];
    return p.motorOnly
      ? notes.filter((n) => !['grade', 'helice', 'teclas'].includes(n.anchor ?? ''))
      : notes;
  },
  explode: true,
  cutaway: true,
  cut: { normal: [-1, 0, 0], through: [0, 0, 0] },
  describe: (props) => {
    const p = resolve(props);
    const motion =
      p.rpm > 1
        ? `com a hélice girando a ${formatNumber(Math.round(p.rpm))} rpm`
        : p.humming
          ? 'com a hélice parada e o motor zumbindo'
          : 'com a hélice parada';
    if (p.motorOnly)
      return `Motor de ventilador de mesa: estator com oito bobinas, rotor em gaiola, duas buchas, capacitor, fusível térmico ${p.blown ? 'aberto' : 'inteiro'} e caixa de engrenagens da oscilação.`;
    return `Ventilador de mesa de 30 cm, ${p.speed === 0 ? 'desligado' : `na velocidade ${p.speed}`}, ${motion}${p.blown ? ', com o fusível térmico do enrolamento aberto' : ''}.`;
  },
  view: [0.95, 0.3, 1.25],
  animated: (props) => {
    const p = resolve(props);
    return p.rpm > 1 || p.humming;
  },
};

/**
 * One blade as a thin twisted skin: wide and rounded, with more pitch near
 * the hub. In the plane X/Y with the air pushed towards +Z.
 */
function bladeGeometry(): BufferGeometry {
  const nr = 18;
  const na = 16;
  const position: number[] = [];
  const index: number[] = [];
  const point = (i: number, j: number, side: number) => {
    const u = i / nr;
    const v = (j / na) * 2 - 1;
    const r = 22 + (BLADE_R - 22) * u;
    const half =
      (0.3 + 0.52 * Math.sin(Math.min(u * 1.25, 1) * (Math.PI / 2))) * (1 - 0.32 * u ** 5);
    const skew = 0.34 * u * u;
    // The rounded tip: the corners pull in.
    const rr = r - (BLADE_R - 22) * 0.16 * u ** 4 * v ** 4;
    const a = half * v + skew;
    const pitch = 0.62 - 0.3 * u;
    const z = -rr * half * v * Math.tan(pitch) * 0.62 + 5 * (1 - v * v) + side * 0.8;
    position.push(rr * Math.cos(a), rr * Math.sin(a), z);
  };
  for (const side of [1, -1])
    for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) point(i, j, side);
  const n = na + 1;
  const half = (nr + 1) * n;
  const quad = (a: number, b: number, c: number, d: number) => index.push(a, b, c, b, d, c);
  for (let i = 0; i < nr; i++)
    for (let j = 0; j < na; j++) {
      const a = i * n + j;
      quad(a, a + n, a + 1, a + n + 1);
      quad(half + a, half + a + 1, half + a + n, half + a + n + 1);
    }
  // Rim that closes both skins.
  const edge: number[] = [];
  for (let j = 0; j <= na; j++) edge.push(j);
  for (let i = 1; i <= nr; i++) edge.push(i * n + na);
  for (let j = na - 1; j >= 0; j--) edge.push(nr * n + j);
  for (let i = nr - 1; i >= 1; i--) edge.push(i * n);
  edge.forEach((a, k) => {
    const b = edge[(k + 1) % edge.length]!;
    quad(a, a + half, b, b + half);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Half of the wire guard: radial wires bulging to `depth` and three rings. */
function guardGeometry(depth: number, wires: number): BufferGeometry {
  const profile = (u: number): [number, number] => {
    const r = 34 + (GUARD_R - 34) * u;
    return [r, depth * Math.sqrt(Math.max(1 - u ** 3.2, 0))];
  };
  const list: BufferGeometry[] = [];
  for (let i = 0; i < wires; i++) {
    const a = (i / wires) * TAU;
    const points: Vec3[] = Array.from({ length: 9 }, (_, k) => {
      const [r, z] = profile(k === 8 ? 1 : (k / 8) ** 0.75);
      // A slight spiral, as in most guards.
      const b = a + 0.35 * (1 - r / GUARD_R);
      return [r * Math.cos(b), r * Math.sin(b), z];
    });
    list.push(tube(smoothPath(points, 0.5), 0.95, { radial: 5, segments: 20 }));
  }
  for (const u of [0.02, 0.42, 0.78]) {
    const [r, z] = profile(u);
    list.push(new TorusGeometry(r, 1.2, 6, 72).translate(0, 0, z - 1));
  }
  return mergeAll(list);
}

/** Stator lamination with eight inward teeth (outline in the lathe plane). */
function statorShape(): Shape {
  const shape = polygon(new Shape(), arc(STATOR_R, 0, TAU, 72).slice(0, -1));
  const hole: Pt[] = [];
  const pitch = TAU / TEETH;
  for (let i = 0; i < TEETH; i++) {
    const c = i * pitch;
    // Tooth tip along the bore, then the slot out to the yoke and back.
    hole.push(...arc(BORE_R, c - pitch * 0.42, c + pitch * 0.42, 6));
    hole.push(...arc(BORE_R + 2.2, c + pitch * 0.42, c + pitch * 0.2, 2));
    hole.push(...arc(STATOR_R - 6, c + pitch * 0.13, c + pitch * 0.87, 6));
    hole.push(...arc(BORE_R + 2.2, c + pitch * 0.8, c + pitch * 0.58, 2));
  }
  shape.holes.push(polygon(new Path(), hole.reverse()));
  return shape;
}

export default function DeskFan(props: DeskFanProps) {
  const p = resolve(props as PartProps);
  const reduced = useReducedMotion();
  const noise = getNoiseTexture();
  const head = useRef<Group>(null);
  const blades = useRef<Group>(null);
  const rotor = useRef<Group>(null);
  const keys = useRef<(Group | null)[]>([]);
  const clock = useRef({ swing: 0, hum: 0 });

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05);
    const rps = p.rpm > 1 ? (reduced ? Math.min(visualRps(p.rpm), 0.15) : visualRps(p.rpm)) : 0;
    const turn = TAU * rps * step;
    if (blades.current) blades.current.rotation.z += turn;
    if (rotor.current) rotor.current.rotation.z += turn;
    if (!head.current) return;
    if (p.oscillate && rps > 0 && !reduced) clock.current.swing += step * 0.35;
    const swing = p.oscillate ? Math.sin(clock.current.swing) * 0.6 : 0;
    let shake = 0;
    if (p.humming && !reduced) {
      clock.current.hum += step * 90;
      shake = Math.sin(clock.current.hum) * 0.0025;
    }
    head.current.rotation.y = swing + shake;
  });

  useSmooth(
    [0, 1, 2, 3].map((k) => (k === p.speed ? 1 : 0)),
    (down) => down.forEach((d, k) => keys.current[k]?.position.setY(-4 * d)),
  );

  const base = useDisposable(
    () =>
      lathe(
        [
          [0, 0],
          [104, 0],
          [110, 4],
          [110, 10],
          [100, 20],
          [62, 32],
          [34, 40],
          [28, 52],
          [0, 52],
        ],
        72,
      ),
    [],
  );
  const column = useDisposable(
    () =>
      lathe(
        [
          [0, 48],
          [24, 48],
          [20, 70],
          [16, 120],
          [15, 250],
          [18, 272],
          [18, 284],
          [0, 284],
        ],
        48,
      ),
    [],
  );
  const panel = useDisposable(() => roundedBox(112, 12, 44, 12, 3), []);
  const key = useDisposable(() => roundedBox(20, 9, 26, 3.5, 1.4), []);
  const yoke = useDisposable(() => roundedBox(30, 46, 30, 9, 3), []);

  const front = useDisposable(() => guardGeometry(58, 54), []);
  const rear = useDisposable(() => guardGeometry(46, 48), []);
  const rim = useDisposable(
    () =>
      lathe(
        [
          [GUARD_R - 1, -6],
          [GUARD_R + 4, -6],
          [GUARD_R + 5, -4],
          [GUARD_R + 5, 4],
          [GUARD_R + 4, 6],
          [GUARD_R - 1, 6],
          [GUARD_R - 1, -6],
        ],
        96,
      ).rotateX(Math.PI / 2),
    [],
  );
  const cap = useDisposable(
    () =>
      lathe(
        [
          [0, -3],
          [37, -3],
          [38, 0],
          [34, 3],
          [0, 5],
        ],
        56,
      ).rotateX(Math.PI / 2),
    [],
  );
  const blade = useDisposable(
    () => mergeAll([0, 1, 2].map((i) => bladeGeometry().rotateZ((i * TAU) / 3))),
    [],
  );
  const hub = useDisposable(
    () =>
      lathe(
        [
          [0, -14],
          [26, -14],
          [27, -12],
          [27, 10],
          [23, 17],
          [10, 21],
          [0, 21.5],
        ],
        48,
      ).rotateX(Math.PI / 2),
    [],
  );

  // Motor, built along Z (the shaft), centred on the stack.
  const stator = useDisposable(() => {
    const g = extrudeZ(statorShape(), STACK);
    return g;
  }, []);
  const coils = useDisposable(
    () =>
      mergeAll(
        Array.from({ length: TEETH }, (_, i) =>
          toothCoil({
            width: 8.6,
            length: STACK + 3,
            build: 5,
            r0: BORE_R + 3,
            r1: STATOR_R - 6.5,
            angle: (i * TAU) / TEETH,
            y: 0,
            taper: 1.25,
            wire: 0.35,
          }),
        ),
      ).rotateX(Math.PI / 2),
    [],
  );
  const cage = useDisposable(() => {
    const bars = Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * TAU;
      return new CylinderGeometry(1.1, 1.1, STACK + 4, 8)
        .rotateX(Math.PI / 2)
        .translate(20.4 * Math.cos(a), 20.4 * Math.sin(a), 0);
    });
    const ends = [-1, 1].map((s) =>
      new CylinderGeometry(20.8, 20.8, 4, 48)
        .rotateX(Math.PI / 2)
        .translate(0, 0, (s * (STACK + 4)) / 2),
    );
    return mergeAll([...bars, ...ends]);
  }, []);
  // Stamped end bracket with the seat of the bushing.
  const bracket = useDisposable(
    () =>
      lathe(
        [
          [4.2, 21],
          [12, 21],
          [13, 19],
          [14, 12],
          [36, 9],
          [42, 5],
          [43, 0],
          [41.4, 0],
          [40.6, 4],
          [35, 7.4],
          [12.4, 10.4],
          [11.4, 18],
          [4.2, 18],
          [4.2, 21],
        ],
        56,
      ),
    [],
  );
  const bushing = useDisposable(
    () =>
      lathe(
        [
          [4.05, -6],
          [7, -6],
          [9.6, -2],
          [9.6, 2],
          [7, 6],
          [4.05, 6],
          [4.05, -6],
        ],
        40,
      ).rotateX(Math.PI / 2),
    [],
  );
  const cover = useDisposable(
    () =>
      lathe(
        [
          [46, 0],
          [50, 0],
          [51, -20],
          [50, -56],
          [44, -82],
          [30, -96],
          [0, -101],
          [0, -98],
          [28.6, -93.4],
          [41.6, -80.4],
          [47.2, -55],
          [48.2, -20],
          [46, 0],
        ],
        64,
      ).rotateX(Math.PI / 2),
    [],
  );
  const gears = useDisposable(() => spurGear(28, 0.8, -3, 3, { bore: 2 }).rotateX(Math.PI / 2), []);
  const rotorCore = useDisposable(
    () => new CylinderGeometry(21.4, 21.4, STACK, 56).rotateX(Math.PI / 2),
    [],
  );
  const capacitor = useDisposable(() => roundedBox(32, 20, 17, 2.5, 1), []);
  const gearbox = useDisposable(() => roundedBox(34, 22, 30, 5, 1.5), []);
  const wires = useDisposable(
    () =>
      mergeAll([
        tube(
          smoothPath(
            [
              [18, 30, -14],
              [30, 38, -24],
              [44, 26, -34],
              [47, 6, -38],
            ],
            0.5,
          ),
          1.1,
          { radial: 8 },
        ),
        tube(
          smoothPath(
            [
              [8, 33, -14],
              [24, 44, -28],
              [40, 30, -40],
              [47, 1, -42],
            ],
            0.5,
          ),
          1.1,
          { radial: 8 },
        ),
        tube(
          smoothPath(
            [
              [-20, 26, -15],
              [-30, 6, -30],
              [-20, -26, -40],
              [-8, -50, -34],
            ],
            0.5,
          ),
          1.1,
          { radial: 8 },
        ),
      ]),
    [],
  );
  const cord = useDisposable(
    () =>
      tube(
        smoothPath(
          [
            [0, 12, -92],
            [6, 8, -120],
            [40, 3, -150],
            [96, 3, -146],
            [140, 3, -110],
          ],
          0.5,
        ),
        3,
        { radial: 10, segments: 90 },
      ),
    [],
  );

  const print = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#eef1f2';
      ['0', '1', '2', '3'].forEach((t, i) =>
        fitText(ctx, t, (w * (i + 0.5)) / 4, h / 2, w * 0.1, h * 0.8, {
          weight: 700,
          family: FONT_SANS,
        }),
      );
    },
    'ventilador-teclas',
    { width: 512, height: 64, fonts: [`700 40px ${FONT_SANS}`] },
  );
  const capPrint = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#2b2e33';
      fitText(ctx, '5 µF ±5%', w / 2, h * 0.36, w * 0.9, h * 0.32, { weight: 700 });
      fitText(ctx, '250 V~  50/60 Hz', w / 2, h * 0.72, w * 0.9, h * 0.2, { weight: 600 });
    },
    'ventilador-capacitor',
    { width: 384, height: 192, fonts: [`700 40px ${FONT_SANS}`] },
  );

  const winding = p.heatView ? heatColor(25 + (p.temperature - 25) * 1.7) : '#b4582c';
  const plastic = {
    preset: 'absWhite',
    color: '#e9ecec',
    roughness: 0.35,
    clearcoat: 0.3,
  } as const;

  return (
    <group>
      {/* Base, keys and column. */}
      {!p.motorOnly && (
        <>
          <mesh geometry={base}>
            <Material {...plastic} clip cutColor="#b9bfc0" />
          </mesh>
          <mesh geometry={panel} position={[0, 20, 62]} rotation={[0.3, 0, 0]}>
            <Material preset="absDark" color="#2a3036" roughness={0.45} clip cutColor="#4a525a" />
          </mesh>
          <group position={[0, 27, 63]} rotation={[0.3, 0, 0]}>
            {[0, 1, 2, 3].map((k) => (
              <group key={k} position={[-39 + k * 26, 0, -2]}>
                <group
                  ref={(g) => {
                    keys.current[k] = g;
                  }}
                >
                  <mesh geometry={key}>
                    <Material
                      preset="absGray"
                      color={k === 0 ? '#c4483c' : '#5f7f92'}
                      roughness={0.4}
                    />
                  </mesh>
                </group>
              </group>
            ))}
            <Decal
              map={print}
              width={104}
              height={9}
              position={[0, 5.2, 16]}
              rotation={[-Math.PI / 2, 0, 0]}
            />
            <Anchor name="teclas" position={[39, 10, 8]} />
          </group>
          <mesh geometry={column}>
            <Material {...plastic} clip cutColor="#b9bfc0" />
          </mesh>
          <mesh geometry={cord}>
            <Material preset="rubber" color="#e3e6e6" roughness={0.7} />
          </mesh>
        </>
      )}

      {/* Head: turns around the column. */}
      <group ref={head} position={[0, p.motorOnly ? 56 : HEAD_Y, 0]}>
        {!p.motorOnly && (
          <>
            <mesh geometry={yoke} position={[0, -64, -28]}>
              <Material {...plastic} />
            </mesh>

            <Explode offset={[0, 0, 250]}>
              <mesh geometry={front} position={[0, 0, 62]}>
                <Material preset="chrome" color="#dfe3e6" roughness={0.22} clip />
              </mesh>
              <mesh geometry={rim} position={[0, 0, 62]}>
                <Material {...plastic} color="#5f7f92" clip />
              </mesh>
              <mesh geometry={cap} position={[0, 0, 119]}>
                <Material {...plastic} color="#5f7f92" clip />
              </mesh>
              <Anchor name="grade" position={[110, 110, 100]} />
            </Explode>

            <Explode offset={[0, 0, 150]}>
              <group ref={blades} position={[0, 0, 74]}>
                <mesh geometry={blade}>
                  <Material
                    color="#8fc3d6"
                    roughness={0.18}
                    metalness={0}
                    clearcoat={0.6}
                    transparent
                    opacity={0.78}
                    side={DoubleSide}
                    clip
                  />
                </mesh>
                <mesh geometry={hub}>
                  <Material preset="absGray" color="#4c7f95" roughness={0.3} clip />
                </mesh>
              </group>
              <Anchor name="helice" position={[70, -80, 78]} />
            </Explode>

            <Explode offset={[0, 0, 84]}>
              <mesh geometry={rear} position={[0, 0, 62]} rotation={[0, Math.PI, 0]}>
                <Material preset="chrome" color="#dfe3e6" roughness={0.22} clip />
              </mesh>
            </Explode>
          </>
        )}

        {/* Motor. */}
        <group position={[0, 0, -20]}>
          <mesh geometry={stator}>
            <Material preset="siliconSteel" roughnessMap={noise} clip cutColor="#6b6e72" />
          </mesh>
          <mesh geometry={coils}>
            <Material
              preset="magnetWire"
              color={winding}
              clip
              cutColor={winding}
              {...(p.heatView
                ? { metalness: 0.1, emissive: winding, emissiveIntensity: 0.35 }
                : {})}
            />
          </mesh>
          <Anchor name="enrolamento" position={[26, 22, 18]} />
          {/* Thermal fuse under the tie, on the end turns. */}
          <group position={[0, 32, -20]} rotation={[0, 0, Math.PI / 2]}>
            <mesh>
              <cylinderGeometry args={[2.6, 2.6, 13, 24]} />
              <Material preset="tin" color={p.blown ? '#9a7f55' : '#dedcd5'} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.6, 0.6, 26, 12]} />
              <Material preset="tin" />
            </mesh>
            <mesh>
              <cylinderGeometry args={[3.1, 3.1, 3, 24]} />
              <Material preset="paper" color="#efe6cc" />
            </mesh>
          </group>
          <Anchor name="fusivel" position={[0, 35, -22]} />

          <Explode offset={[0, 0, 52]}>
            <group ref={rotor}>
              <mesh geometry={rotorCore}>
                <Material preset="siliconSteel" color="#8d9094" />
              </mesh>
              <mesh geometry={cage}>
                <Material preset="aluminum" roughness={0.4} />
              </mesh>
              <mesh position={[0, 0, 20]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[4, 4, 150, 28]} />
                <Material preset="steel" color="#d0d3d6" roughness={0.18} />
              </mesh>
            </group>
          </Explode>
          {([1, -1] as const).map((s) => (
            <Explode key={s} offset={[0, 0, s > 0 ? 76 : -34]}>
              <mesh
                geometry={bracket}
                position={[0, 0, s * (STACK / 2)]}
                rotation={[(s * Math.PI) / 2, 0, 0]}
              >
                <Material preset="zinc" roughness={0.4} clip cutColor="#8b8f93" />
              </mesh>
              <mesh geometry={bushing} position={[0, 0, s * (STACK / 2 + 14)]}>
                <Material preset="brass" color="#b88746" roughness={0.5} clip />
              </mesh>
              {s > 0 && <Anchor name="bucha" position={[8, 6, STACK / 2 + 20]} />}
            </Explode>
          ))}

          {/* Capacitor on the side of the motor. */}
          <Explode offset={[62, 0, -10]}>
            <group position={[0, -4, -46]}>
              <mesh geometry={capacitor}>
                <Material preset="absWhite" color="#f3f1ea" roughness={0.5} />
              </mesh>
              <Decal map={capPrint} width={26} height={13} position={[0, 10, 8.55]} />
              <Decal
                map={capPrint}
                width={26}
                height={13}
                position={[0, 10, -8.55]}
                rotation={[0, Math.PI, 0]}
              />
              <Anchor name="capacitor" position={[14, 18, 8]} />
            </group>
          </Explode>
          <Explode offset={[0, 0, -64]}>
            <group position={[0, -26, -42]}>
              <mesh geometry={gearbox}>
                <Material preset="nylonNatural" clip />
              </mesh>
              <mesh geometry={gears} position={[0, 16, -17]}>
                <Material preset="nylonNatural" color="#d9d3bd" />
              </mesh>
              <Anchor name="engrenagens" position={[10, 18, -20]} />
            </group>
          </Explode>
          <mesh geometry={wires}>
            <Material preset="pvc" color="#b8322a" clip />
          </mesh>
        </group>

        <Explode offset={[0, 0, -190]}>
          <mesh geometry={cover} position={[0, 0, 4]}>
            <Material {...plastic} clip cutColor="#b9bfc0" />
          </mesh>
        </Explode>
      </group>
    </group>
  );
}

/** Extrudes an outline drawn in X/Y along Z, centred on z = 0. */
function extrudeZ(shape: Shape, length: number): BufferGeometry {
  return new ExtrudeGeometry(shape, {
    depth: length,
    bevelEnabled: false,
    curveSegments: 4,
  }).translate(0, 0, -length / 2);
}
