/**
 * An old-style flashlight with two AA cells, a small filament bulb and a
 * metal strip along the body: the simplest complete circuit there is. The
 * cutaway shows the whole path, and the dots follow the conventional
 * current: front cell, tip of the bulb, filament, shell of the bulb, strip,
 * switch, spring, back cell. Generic, 14 cm long.
 */
import { useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  CanvasTexture,
  Curve,
  CylinderGeometry,
  DoubleSide,
  FrontSide,
  Vector3,
  type Group,
} from 'three';
import { Anchor, Explode, useView } from '../core/view';
import { CurrentFlow } from '../fx/CurrentFlow';
import { emission, GlowSprite } from '../fx/glow';
import { Material } from '../materials/Material';
import { tube } from '../shapes/geometry';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import BatteryAa from './battery-aa';
import { ClearGlass, lathe, scaleUv, useFollow } from './_power-shared';

type Cells = 'certas' | 'uma-invertida' | 'uma-so';

export interface FlashlightProps {
  /** The switch is on. */
  on?: boolean;
  /** How the cells are in the tube. */
  cells?: Cells;
}

const AXIS = 24;
/** Inner and outer radius of the tube. */
const RI = 10.4;
const RO = 12.2;
const TAIL = -62;
const NECK = 50;
const FRONT = 78;
const CELL_L = 50.5;
const CELL_R = 7.25;
/** Strip inside the top of the tube, broken at the switch. */
const STRIP_Y = 9.2;
const GAP: [number, number] = [-6, 4];
const FILAMENT: Vec3 = [64.5, 0, 0];

const cellsOf = (p: PartProps): Cells =>
  p.cells === 'uma-invertida' || p.cells === 'uma-so' ? p.cells : 'certas';
const isLit = (p: PartProps) => !!p.on && cellsOf(p) === 'certas';

export const meta: PartMeta = {
  id: 'flashlight',
  label: 'Lanterna',
  category: 'energia',
  summary:
    'Lanterna de duas pilhas com lâmpada de filamento: em corte, dá para ver o caminho completo da corrente.',
  defaults: { on: true, cells: 'certas' },
  controls: {
    on: { kind: 'toggle', label: 'Chave ligada' },
    cells: {
      kind: 'select',
      label: 'Pilhas',
      options: [
        { value: 'certas', label: 'Duas, em série' },
        { value: 'uma-invertida', label: 'Uma delas invertida' },
        { value: 'uma-so', label: 'Só uma' },
      ],
    },
  },
  annotations: [
    { at: [-14, AXIS + 5, 5], text: 'Fonte: as pilhas', anchor: 'cells' },
    { at: [TAIL + 6, AXIS, 4], text: 'Condutor: a mola, no polo negativo', anchor: 'spring' },
    { at: [-34, AXIS + STRIP_Y, 1], text: 'Condutor: a lâmina de metal', anchor: 'strip' },
    { at: [0, AXIS + RO + 4, 0], text: 'Chave: abre e fecha o caminho', anchor: 'switch' },
    { at: [64, AXIS + 3, 3], text: 'Carga: a lâmpada', anchor: 'bulb' },
    { at: [70, AXIS + 16, 2], text: 'Refletor: junta a luz para a frente', anchor: 'reflector' },
  ],
  explode: true,
  cutaway: true,
  describe: (p) => {
    const kind = 'Lanterna de duas pilhas AA com lâmpada de filamento';
    if (isLit(p))
      return `${kind}, acesa: a chave fecha o caminho e a corrente dá a volta completa.`;
    if (!p.on) return `${kind}, com a chave desligada: o caminho está aberto e não passa corrente.`;
    return cellsOf(p) === 'uma-so'
      ? `${kind}, com uma pilha só: falta um pedaço do caminho, e ela não acende.`
      : `${kind}, com uma pilha invertida: as duas tensões se cancelam, e ela não acende.`;
  },
  view: [0.35, 0.42, 1.5],
  stage: { margin: 1.08 },
  animated: isLit,
};

/** The spring at the tail: narrow against the cell, wide against the cap. */
class ConeSpring extends Curve<Vector3> {
  constructor() {
    super();
  }

  override getPoint(t: number, target = new Vector3()) {
    const a = t * Math.PI * 2 * 4.5;
    const r = 6.2 - 3.4 * t;
    return target.set(t * 8.6, Math.cos(a) * r, Math.sin(a) * r);
  }
}

/** Lathe around the x axis: the profile gives radius and x. */
const turned = (profile: [number, number][], segments = 72) =>
  lathe(profile, segments, { angle: 35, seam: Math.PI }).rotateZ(-Math.PI / 2);

function beamTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createLinearGradient(0, 0, 0, 128);
  gradient.addColorStop(0, 'rgba(255,255,255,0)');
  gradient.addColorStop(1, 'rgba(255,255,255,0.55)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 4, 128);
  return new CanvasTexture(canvas);
}

export default function Flashlight(props: FlashlightProps) {
  const p = { ...meta.defaults, ...props } as PartProps;
  const cells = cellsOf(p);
  const lit = isLit(p);
  const { cutaway } = useView();

  const body = useDisposable(
    () =>
      turned([
        [RI, TAIL + 6],
        [RO, TAIL + 6],
        [RO, NECK - 6],
        [RO + 1.2, NECK - 4],
        [RO + 1.2, NECK],
        [RI, NECK],
        [RI, TAIL + 6],
      ]),
    [],
  );
  const cap = useDisposable(() => {
    const ribs: [number, number][] = [];
    for (let i = 0; i < 6; i++) {
      const x = TAIL + 1.5 + i * 2;
      ribs.push([RO + 1.6, x], [RO + 1.6, x + 1.1], [RO + 1, x + 1.4], [RO + 1, x + 1.8]);
    }
    return turned([
      [0, TAIL - 1.8],
      [RO - 1, TAIL - 1.8],
      [RO + 1, TAIL - 0.4],
      ...ribs,
      [RO + 0.1, TAIL + 14],
      [RO + 0.1, TAIL + 6],
      [RI, TAIL + 6],
      [RI, TAIL],
      [0, TAIL],
    ]);
  }, []);
  const head = useDisposable(
    () =>
      turned([
        [RO + 1.3, NECK - 5],
        [RO + 3.4, NECK - 4],
        [RO + 4, NECK + 2],
        [20.5, FRONT - 8],
        [21.6, FRONT - 6],
        [21.6, FRONT + 1.5],
        [19.6, FRONT + 1.5],
        [19.6, FRONT - 6],
        [RO + 1.3, NECK + 1],
        [RO + 1.3, NECK - 5],
      ]),
    [],
  );
  const reflector = useDisposable(() => {
    // Parabola with the filament at its focus.
    const focus = 2.6;
    const vertex = FILAMENT[0] - focus;
    const inside: [number, number][] = [];
    for (let i = 0; i <= 22; i++) {
      const r = 5.8 + (i / 22) * 13.4;
      inside.push([r, Math.min(vertex + (r * r) / (4 * focus * 2.6), FRONT - 1.4)]);
    }
    return turned([...inside.map(([r, x]): [number, number] => [r + 0.6, x]).reverse(), ...inside]);
  }, []);
  const spring = useDisposable(
    () => tube(new ConeSpring(), 0.55, { radial: 10, segments: 260 }),
    [],
  );
  const bulbGlass = useDisposable(() => {
    const out: [number, number][] = [
      [3.4, 58.2],
      [3.4, 59.4],
    ];
    for (let i = 0; i <= 24; i++) {
      const a = -0.95 + (i / 24) * (Math.PI / 2 + 0.95);
      out.push([Math.max(0, Math.cos(a) * 5.4), 64 + Math.sin(a) * 5.4]);
    }
    return turned(out, 48);
  }, []);
  const shell = useDisposable(
    () =>
      turned([
        [2.4, 51.4],
        [4.2, 52.2],
        [4.2, 55.4],
        [6, 55.6],
        [6, 56.6],
        [4.1, 56.8],
        [4.1, 59],
        [3.3, 59],
      ]),
    [],
  );
  const beam = useDisposable(() => {
    const geometry = new CylinderGeometry(27, 18.6, 38, 64, 1, true).rotateZ(-Math.PI / 2);
    return geometry;
  }, []);
  const beamMap = useDisposable(() => beamTexture(), []);
  const grip = useDisposable(() => {
    const g = new CylinderGeometry(RO + 0.25, RO + 0.25, 34, 72, 1, true);
    scaleUv(g, 1, 1);
    return g.rotateZ(Math.PI / 2);
  }, []);

  const slider = useRef<Group>(null);
  useFollow(p.on ? 1 : 0, (v) => {
    if (slider.current) slider.current.position.x = -8 + v * 7;
  });

  // Conventional current, a little in front of the cut so the dots stay in sight.
  const path = useMemo((): Vec3[] => {
    const z = 1.6;
    return [
      [TAIL + 8, 0, z],
      [NECK + 1, 0, z],
      [57, 1.2, z],
      [61, 1.6, z],
      [FILAMENT[0], 1.6, z],
      [FILAMENT[0], -1.6, z],
      [60, -1.6, z],
      [57, 3.8, z],
      [54, 5, z],
      [NECK, STRIP_Y, z],
      [TAIL + 1, STRIP_Y, z],
      [TAIL + 1, 4.5, z],
      [TAIL + 8, 0, z],
    ];
  }, []);

  const glow = emission('#ffb65a', lit ? 1 : 0);
  const cellAt = (i: number): Vec3 => [TAIL + 9 + CELL_L * (i + 0.5), -CELL_R, 0];

  return (
    <group position={[0, AXIS, 0]}>
      {/* Tube, grip and cap. */}
      <Explode offset={[0, -34, 0]}>
        <mesh geometry={body}>
          <Material preset="absRed" color="#a81712" clip side={FrontSide} />
        </mesh>
        {[-30, 30].map((x) => (
          <mesh key={x} geometry={grip} position={[x, 0, 0]} scale={[0.42, 1, 1]}>
            <Material preset="rubber" clip side={FrontSide} />
          </mesh>
        ))}
      </Explode>
      <Explode offset={[-34, 0, 0]}>
        <mesh geometry={cap}>
          <Material preset="absBlack" clip />
        </mesh>
        <mesh geometry={spring} position={[TAIL + 0.6, 0, 0]}>
          <Material preset="nickel" />
        </mesh>
        <Anchor name="spring" position={[TAIL + 5, 3, 4]} />
      </Explode>

      {/* The strip, in two pieces, and the switch that joins them. */}
      <Explode offset={[0, 16, 0]}>
        {[
          [TAIL + 0.8, GAP[0]],
          [GAP[1], NECK + 1],
        ].map(([a, b]) => (
          <mesh key={a} position={[(a! + b!) / 2, STRIP_Y, 0]}>
            <boxGeometry args={[b! - a!, 0.5, 4.6]} />
            <Material preset="brass" />
          </mesh>
        ))}
        <mesh position={[TAIL + 0.7, STRIP_Y / 2 + 1.2, 0]}>
          <boxGeometry args={[0.5, STRIP_Y - 2.4, 4.6]} />
          <Material preset="brass" />
        </mesh>
        <mesh position={[52.6, 7, 0]} rotation={[0, 0, -0.95]}>
          <boxGeometry args={[5.8, 0.5, 4.6]} />
          <Material preset="brass" />
        </mesh>
        <Anchor name="strip" position={[-34, STRIP_Y, 2]} />
      </Explode>
      <Explode offset={[0, 34, 0]}>
        <mesh position={[-1, RO - 0.1, 0]}>
          <boxGeometry args={[26, 1.6, 9]} />
          <Material preset="absBlack" />
        </mesh>
        <group ref={slider}>
          <mesh position={[3.5, RO + 2, 0]}>
            <boxGeometry args={[11, 3.4, 7]} />
            <Material preset="absDark" color="#3a3d42" />
          </mesh>
          {[-3, 0, 3].map((dx) => (
            <mesh key={dx} position={[3.5 + dx, RO + 4, 0]}>
              <boxGeometry args={[1, 0.8, 7]} />
              <Material preset="absDark" color="#4a4d53" />
            </mesh>
          ))}
          {/* The moving contact. */}
          <mesh position={[0, STRIP_Y + 0.55, 0]}>
            <boxGeometry args={[13.5, 0.5, 4]} />
            <Material preset="copper" />
          </mesh>
          <mesh position={[2, STRIP_Y + 1.4, 0]}>
            <boxGeometry args={[2.4, 1.8, 3]} />
            <Material preset="absDark" color="#3a3d42" />
          </mesh>
        </group>
        <Anchor name="switch" position={[2, RO + 4.4, 1]} />
      </Explode>

      {/* The cells: the positive tips look to the bulb. */}
      <group>
        {(cells === 'uma-so' ? [1] : [0, 1]).map((i) => (
          <group
            key={i}
            position={cellAt(i)}
            rotation={[0, cells === 'uma-invertida' && i === 0 ? Math.PI : 0, 0]}
          >
            <BatteryAa />
          </group>
        ))}
        <Anchor name="cells" position={[-10, 5, 5]} />
      </group>

      {/* Bulb. */}
      <Explode offset={[16, 0, 0]}>
        <mesh geometry={shell}>
          <Material preset="brass" />
        </mesh>
        <mesh position={[50.9, 0, 0]}>
          <sphereGeometry args={[1.7, 24, 16]} />
          <Material preset="tin" />
        </mesh>
        <mesh geometry={bulbGlass}>
          <Material preset="glass" thin />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[61.3, s * 1.6, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.16, 0.16, 6.6, 10]} />
            <Material preset="nickel" />
          </mesh>
        ))}
        <mesh position={FILAMENT}>
          <cylinderGeometry args={[0.3, 0.3, 3.3, 12]} />
          <Material color="#4a4a4d" metalness={0.6} roughness={0.5} {...glow} />
        </mesh>
        <GlowSprite color="#ffc27a" intensity={lit ? 0.9 : 0} size={26} position={FILAMENT} />
        {/* Always in the scene: a light that comes and goes makes every shader compile again. */}
        <pointLight
          position={FILAMENT}
          color="#ffbd70"
          intensity={lit ? 900 : 0}
          distance={120}
          decay={2}
        />
        <Anchor name="bulb" position={[65, 4, 3]} />
      </Explode>

      {/* Head: reflector, lens and ring. */}
      <Explode offset={[44, 0, 0]}>
        <mesh geometry={head}>
          <Material preset="absBlack" clip />
        </mesh>
        <mesh geometry={reflector}>
          <Material preset="chrome" clip side={DoubleSide} cutColor="#9aa0a8" />
        </mesh>
        <mesh position={[FRONT - 0.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[19.4, 19.4, 1, 64]} />
          <ClearGlass />
        </mesh>
        <Anchor name="reflector" position={[72, 14, 2]} />
      </Explode>

      {lit && (
        <mesh
          geometry={beam}
          position={[FRONT + 20, 0, 0]}
          renderOrder={8}
          userData={{ noShadow: true }}
        >
          <meshBasicMaterial
            map={beamMap}
            color="#ffd9a0"
            transparent
            opacity={0.4}
            blending={AdditiveBlending}
            depthWrite={false}
            side={DoubleSide}
            toneMapped={false}
          />
        </mesh>
      )}
      {lit && cutaway && (
        <CurrentFlow
          points={path}
          current={0.5}
          convention="convencional"
          spacing={8}
          radius={1}
          bend={1.5}
          xray
        />
      )}

      {/* A small stand keeps it level on the bench. */}
      <mesh position={[-34, -(AXIS + RO) / 2 - 0.2, 0]}>
        <boxGeometry args={[9, AXIS - RO, 20]} />
        <Material preset="absGray" />
      </mesh>
    </group>
  );
}
