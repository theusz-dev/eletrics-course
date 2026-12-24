/**
 * An outlet being checked: the NBR 14136 outlet of the kit on a plastered
 * brick wall, a three-lamp tester plugged into it, and the wall opened under
 * the plate so the three wires that reach the terminals are in sight. Each
 * terminal can get any conductor (or none), like the wiring mistakes of
 * lesson 7.5. The tester has one lamp for each pair of holes; lamp order and
 * colours change between real testers. Real size, generic, no brand.
 */
import { Shape } from 'three';
import { Anchor } from '../core/view';
import { GlowSprite, emission } from '../fx/glow';
import { Material } from '../materials/Material';
import { getNoiseTexture, useCanvasTexture } from '../materials/textures';
import { Wire, useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { extrudeAlongZ } from './_em-geometry';
import { PVC, polygonPath, useEarthStripeTexture } from './_home-kit';
import { corrugatedConduitGeometry } from './_house-geometry';
import { RoundedBox, Tag } from './_lesson-scene-kit';
import OutletNbr14136 from './outlet-nbr14136';

type Conductor = 'fase' | 'fase2' | 'neutro' | 'terra' | 'solto' | 'ponte';
const CONDUCTORS: Conductor[] = ['fase', 'fase2', 'neutro', 'terra', 'solto', 'ponte'];

export interface OutletTesterProps {
  /** Conductor on each terminal; `solto` = loose, `ponte` = bridged from the neutral terminal. */
  f?: Conductor;
  n?: Conductor;
  t?: Conductor;
  /** Tester lamps. */
  lampFN?: boolean;
  lampFT?: boolean;
  lampNT?: boolean;
  /** The tester is plugged in. */
  tester?: boolean;
}

/** Centre of the outlet above the bottom of the wall, and its terminals (same as the outlet part). */
const CY = 128;
const TERMINAL_X = { n: -14, t: 0, f: 14 } as const;
const ENTRY_Y = CY - 4.5;
const WALL = { w: 190, h: 206, d: 46 };
const OPENING = { w: 58, y0: 14, y1: 176 };
const WIRE_R = 1.9;

const NAMES: Record<Conductor, string> = {
  fase: 'fase',
  fase2: 'outra fase',
  neutro: 'neutro',
  terra: 'terra',
  solto: 'nada (fio solto)',
  ponte: 'uma ponte vinda do neutro',
};
const COLORS: Record<'fase' | 'fase2' | 'neutro', string> = {
  fase: PVC.vermelho,
  fase2: PVC.preto,
  neutro: PVC.azulClaro,
};

const conductor = (v: unknown, fallback: Conductor): Conductor =>
  CONDUCTORS.includes(v as Conductor) ? (v as Conductor) : fallback;

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    f: conductor(p.f, 'fase'),
    n: conductor(p.n, 'neutro'),
    t: conductor(p.t, 'terra'),
    lamps: [p.lampFN === true, p.lampFT === true, p.lampNT === true] as const,
    tester: p.tester !== false,
  };
};

const options = CONDUCTORS.map((value) => ({
  value,
  label: NAMES[value][0]!.toUpperCase() + NAMES[value].slice(1),
}));

export const meta: PartMeta = {
  id: 'outlet-tester',
  label: 'Tomada com testador',
  category: 'conexoes',
  summary:
    'Tomada de parede com um testador de três luzes encaixado e a parede aberta embaixo, mostrando os três fios que chegam aos bornes.',
  defaults: {
    f: 'fase',
    n: 'neutro',
    t: 'terra',
    lampFN: true,
    lampFT: true,
    lampNT: false,
    tester: true,
  },
  controls: {
    f: { kind: 'select', label: 'Borne F', options },
    n: { kind: 'select', label: 'Borne N', options },
    t: { kind: 'select', label: 'Borne T', options },
    lampFN: { kind: 'toggle', label: 'Luz F–N' },
    lampFT: { kind: 'toggle', label: 'Luz F–T' },
    lampNT: { kind: 'toggle', label: 'Luz N–T' },
    tester: { kind: 'toggle', label: 'Testador encaixado' },
  },
  annotations: (props) => {
    const p = read(props);
    return [
      ...(p.tester
        ? [{ at: [18, CY + 24, 44] as Vec3, text: 'Testador: uma luz para cada par de furos' }]
        : []),
      { at: [-15, 46, -10], text: `Borne N: ${NAMES[p.n]}` },
      { at: [0, 40, -8], text: `Borne T: ${NAMES[p.t]}` },
      { at: [15, 46, -10], text: `Borne F: ${NAMES[p.f]}` },
      { at: [0, 22, -10], text: 'Eletroduto que vem do quadro' },
    ];
  },
  describe: (props) => {
    const p = read(props);
    const names = ['F–N', 'F–T', 'N–T'].filter((_, i) => p.lamps[i]);
    return `Tomada numa parede aberta embaixo do espelho. Borne F com ${NAMES[p.f]}, borne N com ${NAMES[p.n]}, borne T com ${NAMES[p.t]}.${p.tester ? ` No testador encaixado, ${names.length ? `acesas: ${names.join(' e ')}` : 'nenhuma luz acesa'}.` : ''}`;
  },
  view: [0.42, 0.2, 1.3],
  stage: { margin: 1.08 },
};

/** Jagged hole of a wall opened with a chisel. */
function openingPoints(): [number, number][] {
  const out: [number, number][] = [];
  const j = [0, 2.5, -1.5, 3, -2, 1, 3.4, -1, 2, 0];
  const { w, y0, y1 } = OPENING;
  for (let k = 0; k < 10; k++) out.push([-w / 2 + (k * w) / 9, y0 + j[k]!]);
  for (let k = 1; k < 10; k++) out.push([w / 2 + j[k]!, y0 + (k * (y1 - y0)) / 9]);
  for (let k = 1; k < 10; k++) out.push([w / 2 - (k * w) / 9, y1]);
  for (let k = 1; k < 9; k++) out.push([-w / 2 - j[k]!, y1 - (k * (y1 - y0)) / 9]);
  return out;
}

function wallShape(): Shape {
  const s = new Shape();
  s.moveTo(-WALL.w / 2, 0);
  s.lineTo(WALL.w / 2, 0);
  s.lineTo(WALL.w / 2, WALL.h);
  s.lineTo(-WALL.w / 2, WALL.h);
  s.closePath();
  s.holes.push(polygonPath(openingPoints()));
  return s;
}

/** From the terminal, behind the plate, through the opening, into the conduit. */
function wirePath(x: number): Vec3[] {
  return [
    [x, ENTRY_Y, -25],
    [x, ENTRY_Y, -36],
    [x, CY - 34, -36],
    [x * 1.1, CY - 62, -14],
    [x * 0.9, 44, -12],
    [x * 0.32, 24, -20],
    [x * 0.32, 8, -20],
  ];
}

/** A wire that comes out of the conduit and stops before the terminal. */
function loosePath(x: number): Vec3[] {
  return [
    [x * 0.32, 8, -20],
    [x * 0.32, 24, -20],
    [x * 0.9, 42, -12],
    [x * 1.3, 52, -3],
    [x * 1.5 + 3, 57, 6],
  ];
}

const LAMP_COLORS = ['#ffa726', '#ffa726', '#ff3d2e'] as const;
const LAMP_NAMES = ['F–N', 'F–T', 'N–T'] as const;

export default function OutletTester(props: OutletTesterProps) {
  const p = read(props as PartProps);
  const noise = getNoiseTexture();
  const stripe = useEarthStripeTexture();
  const plaster = useDisposable(() => extrudeAlongZ(wallShape(), 9, 0.6, { curveSegments: 4 }), []);
  const brick = useDisposable(
    () => extrudeAlongZ(wallShape(), WALL.d - 9, 0, { curveSegments: 4 }),
    [],
  );
  const conduit = useDisposable(() => corrugatedConduitGeometry(10, 24), []);
  const bricks = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#b9ad9b';
      ctx.fillRect(0, 0, w, h);
      const rows = 4;
      for (let r = 0; r < rows; r++)
        for (let c = -1; c < 3; c++) {
          const x = (c + (r % 2) * 0.5) * (w / 2);
          ctx.fillStyle = ['#a9583a', '#b4623f', '#9d4f34'][(r + c + 3) % 3]!;
          ctx.fillRect(x + 6, (r * h) / rows + 6, w / 2 - 12, h / rows - 12);
        }
    },
    'bricks',
    { width: 512, height: 512, repeat: true },
  );

  const holes = [
    { id: 'n', feed: p.n, own: 'neutro' },
    { id: 't', feed: p.t, own: 'terra' },
    { id: 'f', feed: p.f, own: 'fase' },
  ] as const;

  const paint = (c: Conductor) =>
    c === 'terra'
      ? { preset: 'pvc' as const, color: '#ffffff', map: stripe }
      : { preset: 'pvc' as const, color: COLORS[c as 'fase'] ?? COLORS.neutro };

  return (
    <group>
      <mesh geometry={plaster} position={[0, 0, -4.8]} receiveShadow castShadow>
        <Material color="#e4ddcf" roughness={0.94} roughnessMap={noise} />
      </mesh>
      <mesh geometry={brick} position={[0, 0, -9.5 - (WALL.d - 9) / 2]}>
        <Material color="#b06a48" roughness={0.95} roughnessMap={noise} />
      </mesh>
      <mesh position={[0, WALL.h / 2, -WALL.d - 3]}>
        <boxGeometry args={[WALL.w, WALL.h, 6]} />
        <Material color="#ffffff" map={bricks} roughness={0.95} />
      </mesh>

      <mesh geometry={conduit} position={[0, 0, -20]}>
        <Material color="#e8c21f" roughness={0.5} />
      </mesh>

      <group position={[0, CY - 58, 0]}>
        <OutletNbr14136 wires={false} />
      </group>

      {holes.map(({ id, feed, own }) => {
        const x = TERMINAL_X[id];
        const loose = feed === 'solto';
        const bridge = feed === 'ponte';
        const points: Vec3[] = loose
          ? loosePath(x)
          : bridge
            ? [
                [TERMINAL_X.n + 2, ENTRY_Y, -25],
                [TERMINAL_X.n + 2, ENTRY_Y, -33],
                [TERMINAL_X.n + 4, 62, -22],
                [-5, 52, -6],
                [x + 2, 62, -22],
                [x, ENTRY_Y, -33],
                [x, ENTRY_Y, -25],
              ]
            : wirePath(x);
        const end = points[points.length - 1]!;
        return (
          <group key={id}>
            <Wire
              points={points}
              radius={WIRE_R}
              smooth
              radial={16}
              material={paint(loose ? own : bridge ? 'neutro' : feed)}
            />
            {loose && (
              <mesh position={end} rotation={[Math.PI / 3, 0, -0.5]}>
                <cylinderGeometry args={[0.9, 0.9, 12, 16]} />
                <Material preset="copper" />
              </mesh>
            )}
            {!bridge && (
              <Tag
                text={id.toUpperCase()}
                width={9}
                height={8}
                background="#fbfaf4"
                position={[x * 1.05, 50, loose ? -3.5 : -10.4]}
              />
            )}
            <Anchor name={`fio-${id}`} position={[x, 46, -10]} />
          </group>
        );
      })}

      {p.tester && (
        <group position={[0, CY, 0]}>
          <RoundedBox size={[31, 15, 14]} radius={3} position={[0, 0, 7]}>
            <Material preset="absDark" />
          </RoundedBox>
          <RoundedBox size={[50, 66, 24]} radius={5} position={[0, 4, 26]}>
            <Material color="#e9641b" roughness={0.42} roughnessMap={noise} />
          </RoundedBox>
          <RoundedBox size={[42, 34, 2]} radius={0.9} position={[0, 14, 37.6]}>
            <Material preset="absBlack" />
          </RoundedBox>
          {p.lamps.map((on, i) => {
            const color = LAMP_COLORS[i]!;
            const glow = emission(color, on ? 1 : 0, 2.6);
            return (
              <group key={LAMP_NAMES[i]} position={[(i - 1) * 13, 18, 39]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[4.6, 4.9, 1.6, 32]} />
                  <Material preset="chrome" roughness={0.2} />
                </mesh>
                <mesh scale={[1, 1, 0.65]}>
                  <sphereGeometry args={[4, 32, 20]} />
                  <Material
                    color={on ? color : i === 2 ? '#5b1712' : '#6b4a1e'}
                    roughness={0.18}
                    clearcoat={1}
                    emissive={glow.emissive}
                    emissiveIntensity={glow.emissiveIntensity}
                  />
                </mesh>
                <GlowSprite always color={color} intensity={on ? 0.8 : 0} size={26} />
                <Tag
                  text={LAMP_NAMES[i]!}
                  width={11}
                  height={5}
                  color="#f4f4f0"
                  position={[0, -11, -0.2]}
                />
              </group>
            );
          })}
          <Tag
            text="TESTADOR DE TOMADA"
            width={40}
            height={5}
            color="#2a1206"
            position={[0, -10, 38.1]}
          />
          <Tag text="127/220 V~" width={24} height={5} color="#2a1206" position={[0, -18, 38.1]} />
        </group>
      )}
    </group>
  );
}
