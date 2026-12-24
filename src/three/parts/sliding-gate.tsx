/**
 * A sliding gate with its operator, the reference case of module 16: a 4 m
 * opening between two masonry pillars, a 4,3 m steel leaf on V-wheels that
 * run on a ground track, a module 4 rack bolted on the inside face of the
 * leaf, and the operator on its concrete base: induction motor, worm
 * reducer, 18-tooth pinion, run capacitor, control board and the reed
 * sensor that reads the two limit magnets on the rack. A pair of photocells
 * guards the opening and a flashing lamp sits on the right pillar.
 *
 * Scene in millimetres (1 unit = 1 mm), like the rest of the kit: x along
 * the opening (the leaf opens towards −x, behind the wall), y up, z towards
 * the street. The camera looks from the inside of the property. The pinion
 * turns exactly with the leaf (angle = travel ÷ pitch radius). Typical
 * construction; no brand.
 */
import { useFrame } from '@react-three/fiber';
import { Fragment, useRef } from 'react';
import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  Plane,
  Vector3,
  Shape,
  type Group,
  type Mesh,
  type MeshPhysicalMaterial,
} from 'three';
import { useReducedMotion } from '../core/motion';
import { Anchor, Explode } from '../core/view';
import { Material, type MaterialProps } from '../materials/Material';
import { PRESETS } from '../materials/presets';
import { getNoiseTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps } from '../types';
import { extrudeUp } from './_em-geometry';
import { useSmooth } from './_em-kit';
import { spurGearShape } from './_machine-shared';
import { roundedBoxGeometry } from './_passive-common';
import { merge } from './_power-shared';
import { Plant } from './_scene-furniture';
import { Shadowed, Slab, Sun } from './_scene-kit';

type Motion = 'parado' | 'abrindo' | 'fechando';

export interface SlidingGateProps {
  /** 0 = closed, 1 = fully open. */
  position?: number;
  motion?: Motion;
  /** Something stands in the photocell beam. */
  obstacle?: boolean;
  /** `motor` shows only the operator and the stretch of leaf and rack over it. */
  focus?: 'tudo' | 'motor';
}

/** Opening and leaf. */
const OPEN = 4000;
const LEAF = { w: 4300, h: 1800, t: 50, lift: 60 };
const TRAVEL = 4100;
const GATE_Z = -250;
const PILLAR = { w: 300, h: 2200, d: 300 };
const WALL_END = -6600;
/** Rack and pinion (module 4, 18 teeth). */
const MODULE = 4;
const PITCH = Math.PI * MODULE;
const PINION_TEETH = 18;
const PINION_R = (MODULE * PINION_TEETH) / 2;
const RACK = { back: 12, h: 30, y: 400 };
const RACK_PITCH_Z = GATE_Z - LEAF.t / 2 - RACK.back - 1.25 * MODULE;
/** Operator: just inside the left pillar. */
const MOTOR_X = -2100;
const PINION_Z = RACK_PITCH_Z - PINION_R;
const BASE = { w: 420, h: 60, d: 380 };
const HOUSING = { w: 260, h: 300, d: 230 };
const HOUSING_Z = PINION_Z - 20;
/** Limit magnets on the rack, in leaf coordinates. */
const MAGNET_CLOSE = MOTOR_X;
const MAGNET_OPEN = MOTOR_X + TRAVEL;
/** Photocells, inside, across the opening. */
const CELL = { x: 1950, y: 450, z: -700 };

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const position = Math.min(1, Math.max(0, Number(p.position) || 0));
  const motion: Motion = p.motion === 'abrindo' || p.motion === 'fechando' ? p.motion : 'parado';
  return {
    position,
    motion,
    obstacle: p.obstacle === true,
    focus: p.focus === 'motor' ? ('motor' as const) : ('tudo' as const),
  };
};

export const meta: PartMeta = {
  id: 'sliding-gate',
  label: 'Portão deslizante automatizado',
  category: 'eletromecanicos',
  summary:
    'Portão deslizante com o automatizador: folha de aço sobre rodas e trilho, cremalheira, motor com redutor e pinhão, central, fim de curso magnético, fotocélula e giroflex.',
  defaults: { position: 0.35, motion: 'parado', obstacle: false, focus: 'tudo' },
  controls: {
    position: {
      kind: 'number',
      label: 'Abertura (0 = fechado, 1 = aberto)',
      min: 0,
      max: 1,
      step: 0.05,
    },
    motion: {
      kind: 'select',
      label: 'Motor',
      options: [
        { value: 'parado', label: 'Parado' },
        { value: 'abrindo', label: 'Abrindo' },
        { value: 'fechando', label: 'Fechando' },
      ],
    },
    obstacle: { kind: 'toggle', label: 'Obstáculo na fotocélula' },
    focus: {
      kind: 'select',
      label: 'Enquadramento',
      options: [
        { value: 'tudo', label: 'Portão inteiro' },
        { value: 'motor', label: 'Só o automatizador' },
      ],
    },
  },
  annotations: (props) => {
    const p = resolve(props);
    const notes: PartAnnotation[] = [
      { at: [0, 0, 0], anchor: 'leaf', text: 'Folha do portão: corre sobre rodas no trilho' },
      { at: [0, 0, 0], anchor: 'rack', text: 'Cremalheira presa na folha' },
      { at: [0, 0, 0], anchor: 'pinion', text: 'Pinhão do motor: empurra a cremalheira' },
      { at: [0, 0, 0], anchor: 'operator', text: 'Automatizador: motor, redutor e central' },
      { at: [0, 0, 0], anchor: 'board', text: 'Central e capacitor do motor', exploded: true },
      { at: [0, 0, 0], anchor: 'magnet', text: 'Ímãs de fim de curso na cremalheira' },
      {
        at: [0, 0, 0],
        anchor: 'photocell',
        text: p.obstacle ? 'Fotocélula: feixe interrompido' : 'Fotocélula: feixe infravermelho',
      },
      { at: [0, 0, 0], anchor: 'lamp', text: 'Giroflex: pisca com o portão em movimento' },
    ];
    return notes;
  },
  explode: true,
  cutaway: true,
  cut: { normal: [0, 0, 1], through: [0, 0, HOUSING_Z] },
  describe: (props) => {
    const p = resolve(props);
    const pct = Math.round(p.position * 100);
    const state =
      p.motion === 'abrindo'
        ? 'abrindo'
        : p.motion === 'fechando'
          ? 'fechando'
          : pct === 0
            ? 'fechado'
            : pct === 100
              ? 'aberto'
              : 'parado';
    return `Portão deslizante ${state}, ${pct} % aberto${p.obstacle ? ', com um obstáculo no feixe da fotocélula' : ''}.`;
  },
  view: [-0.55, 0.42, -1],
  stage: (props) =>
    props.focus === 'motor'
      ? {}
      : {
          environment: 'externo',
          environmentIntensity: 0.7,
          background: '#bcd3e6',
          surface: false,
          margin: 0.9,
        },
  animated: (props) => resolve(props).motion !== 'parado',
};

/** Half-width of the window around the operator in the `motor` focus. */
const WINDOW = 650;
const FOCUS_PLANES = [
  new Plane(new Vector3(1, 0, 0), -(MOTOR_X - WINDOW)),
  new Plane(new Vector3(-1, 0, 0), MOTOR_X + WINDOW),
  new Plane(new Vector3(0, -1, 0), 950),
];

/** A kit material, or the same preset cut to the focus window. */
function Surface({ focus, ...props }: MaterialProps & { focus: boolean }) {
  if (!focus) return <Material {...props} />;
  const { preset, clip: _clip, cutColor: _cut, ...rest } = props;
  return (
    <meshPhysicalMaterial
      {...(preset ? PRESETS[preset] : {})}
      {...rest}
      clippingPlanes={FOCUS_PLANES}
      clipShadows
    />
  );
}

/** The leaf as one geometry: frame, middle rail and bars (leaf coordinates, bottom at y = 0). */
function leafGeometry() {
  const parts: BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z = 0) =>
    parts.push(new BoxGeometry(w, h, d).translate(x, y, z));
  box(LEAF.w, 80, LEAF.t, 0, 40);
  box(LEAF.w, 50, LEAF.t, 0, LEAF.h - 25);
  box(LEAF.w, 40, 40, 0, 900);
  for (const s of [-1, 1]) box(60, LEAF.h, LEAF.t, s * (LEAF.w / 2 - 30), LEAF.h / 2);
  for (let x = -LEAF.w / 2 + 110; x < LEAF.w / 2 - 80; x += 110)
    box(22, LEAF.h - 120, 22, x, LEAF.h / 2);
  return merge(parts);
}

/** Rack: back strip plus module 4 teeth, drawn in X/Y (Y becomes −Z), extruded up 30 mm. */
function rackShape() {
  const s = new Shape();
  const x0 = -LEAF.w / 2;
  const x1 = LEAF.w / 2;
  const root = RACK.back;
  const tip = RACK.back + 2.25 * MODULE;
  const half = PITCH / 4;
  const flank = 2.25 * MODULE * Math.tan((20 * Math.PI) / 180);
  s.moveTo(x0, 0);
  s.lineTo(x0, root);
  // Tooth centres line up with the pinion at the closed position.
  const first = MAGNET_CLOSE - Math.ceil((MAGNET_CLOSE - x0) / PITCH) * PITCH;
  for (let c = first; c + half + flank < x1; c += PITCH) {
    if (c - half - flank < x0) continue;
    s.lineTo(c - half - flank / 2, root);
    s.lineTo(c - half + flank / 2, tip);
    s.lineTo(c + half - flank / 2, tip);
    s.lineTo(c + half + flank / 2, root);
  }
  s.lineTo(x1, root);
  s.lineTo(x1, 0);
  s.closePath();
  return s;
}

export default function SlidingGate(props: SlidingGateProps) {
  const p = resolve(props as PartProps);
  const noise = getNoiseTexture();
  const reduced = useReducedMotion();

  const leaf = useDisposable(() => leafGeometry(), []);
  const rack = useDisposable(() => extrudeUp(rackShape(), RACK.h, 0, { curveSegments: 1 }), []);
  const pinion = useDisposable(
    () =>
      extrudeUp(
        spurGearShape(PINION_TEETH, MODULE, 20, { phase: -Math.PI / 2 + Math.PI / PINION_TEETH }),
        28,
        0.6,
        {
          curveSegments: 2,
        },
      ),
    [],
  );
  const housing = useDisposable(
    () => roundedBoxGeometry(HOUSING.w, HOUSING.h, HOUSING.d, 18, 6),
    [],
  );
  const wheel = useDisposable(() => new CylinderGeometry(55, 55, 30, 32).rotateX(Math.PI / 2), []);

  const leafRef = useRef<Group>(null);
  const pinionRef = useRef<Group>(null);
  const lampRef = useRef<Mesh>(null);

  useSmooth(
    [p.position],
    ([pos]) => {
      const shift = -pos! * TRAVEL;
      if (leafRef.current) leafRef.current.position.x = shift;
      if (pinionRef.current) pinionRef.current.rotation.y = shift / PINION_R;
    },
    4,
  );

  useFrame(({ clock }) => {
    const mat = lampRef.current?.material as MeshPhysicalMaterial | undefined;
    if (!mat) return;
    const on =
      p.motion !== 'parado' && (reduced || Math.sin(clock.elapsedTime * 2 * Math.PI * 1.5) > 0);
    mat.emissiveIntensity = on ? 3 : 0;
  });

  const beamEnd = p.obstacle ? -120 : CELL.x - 40;
  const motorOnly = p.focus === 'motor';
  const x0 = motorOnly ? MOTOR_X - WINDOW : WALL_END;
  const x1 = motorOnly ? MOTOR_X + WINDOW : OPEN / 2 + PILLAR.w + 400;
  const wallH = motorOnly ? 950 : 1900;
  const pillarH = motorOnly ? 950 : PILLAR.h;

  const Frame = motorOnly ? Fragment : Shadowed;
  return (
    <Frame>
      {/* Ground: driveway slab and the track the wheels run on. */}
      <Slab
        size={[x1 - x0, 30, motorOnly ? 800 : 1700]}
        position={[(x0 + x1) / 2, -15, motorOnly ? -300 : -350]}
        finish="concreto"
      />
      {!motorOnly && (
        <>
          <Slab size={[x1 - x0, 24, 900]} position={[(x0 + x1) / 2, -34, 950]} finish="asfalto" />
          <Slab
            size={[-x0 - OPEN / 2 - PILLAR.w, 26, 620]}
            position={[(x0 - OPEN / 2 - PILLAR.w) / 2, 6, -890]}
            finish="grama"
          />
          <Plant position={[x0 + 700, 18, -900]} h={900} />
          <Plant position={[x0 + 2100, 18, -960]} h={720} />
          <Sun
            from={[-2600, 5200, -4200]}
            target={[-600, 600, -200]}
            radius={4600}
            intensity={2.4}
          />
        </>
      )}
      <mesh position={[(x0 + Math.min(x1, OPEN / 2 + 150)) / 2, 12, GATE_Z]}>
        <boxGeometry args={[Math.min(x1, OPEN / 2 + 150) - x0, 24, 30]} />
        <Material preset="steel" color="#7d8086" roughness={0.6} />
      </mesh>

      {/* Pillars and the wall the leaf slides behind (cut short in the focus). */}
      {[-1, 1].map((s) =>
        motorOnly && s === 1 ? null : (
          <group key={s} position={[s * (OPEN / 2 + PILLAR.w / 2), 0, 0]}>
            <Slab
              size={[PILLAR.w, pillarH, PILLAR.d]}
              position={[0, pillarH / 2, 0]}
              finish="reboco"
              color="#e9dcc4"
            />
          </group>
        ),
      )}
      <Slab
        size={[-x0 - OPEN / 2 - PILLAR.w, wallH, 150]}
        position={[(x0 - OPEN / 2 - PILLAR.w) / 2, wallH / 2, 0]}
        finish={motorOnly ? 'reboco' : 'tijolo'}
      />
      {!motorOnly && (
        <Slab
          size={[-x0 - OPEN / 2 - PILLAR.w, 60, 210]}
          position={[(x0 - OPEN / 2 - PILLAR.w) / 2, wallH + 30, 0]}
          finish="concreto"
        />
      )}

      {/* Leaf, wheels, rack and limit magnets move together. */}
      <group ref={leafRef}>
        <group position={[0, LEAF.lift, GATE_Z]}>
          <mesh geometry={leaf} castShadow={!motorOnly}>
            <Surface
              focus={motorOnly}
              preset="steel"
              color="#2f4a3f"
              metalness={0.45}
              roughness={0.5}
              roughnessMap={noise}
            />
          </mesh>
          <Anchor name="leaf" position={[700, LEAF.h * 0.75, -LEAF.t]} />
        </group>
        {[-1, 1].map((s) => (
          <mesh key={s} geometry={wheel} position={[s * 1750, 55, GATE_Z]}>
            <Surface focus={motorOnly} preset="steel" color="#9a9ea4" roughness={0.35} />
          </mesh>
        ))}
        <mesh geometry={rack} position={[0, RACK.y, GATE_Z - LEAF.t / 2]}>
          <Surface focus={motorOnly} preset="pbtBlack" color="#1d1e21" roughness={0.55} />
        </mesh>
        <Anchor name="rack" position={[800, RACK.y + RACK.h, RACK_PITCH_Z]} />
        {[
          { x: MAGNET_CLOSE, color: '#2f6fde' },
          { x: MAGNET_OPEN, color: '#c0392b' },
        ].map((m) => (
          <group key={m.x} position={[m.x, RACK.y + RACK.h, RACK_PITCH_Z - 30]}>
            <mesh position={[0, 6, 0]}>
              <boxGeometry args={[40, 12, 70]} />
              <Surface focus={motorOnly} preset="steel" color="#b9bbbe" roughness={0.4} />
            </mesh>
            <mesh position={[0, -8, -28]}>
              <boxGeometry args={[34, 20, 16]} />
              <Surface focus={motorOnly} preset="absBlack" color={m.color} roughness={0.5} />
            </mesh>
          </group>
        ))}
        <Anchor name="magnet" position={[MAGNET_OPEN, RACK.y + RACK.h + 20, RACK_PITCH_Z - 60]} />
      </group>

      {/* Operator on its concrete base. */}
      <group position={[MOTOR_X, 0, 0]}>
        <mesh position={[0, BASE.h / 2, HOUSING_Z]}>
          <boxGeometry args={[BASE.w, BASE.h, BASE.d]} />
          <Material preset="ceramicTan" color="#9c978e" roughness={0.95} roughnessMap={noise} />
        </mesh>
        <mesh position={[0, BASE.h + 6, HOUSING_Z]}>
          <boxGeometry args={[HOUSING.w + 40, 12, HOUSING.d + 30]} />
          <Material preset="aluminum" roughness={0.45} />
        </mesh>
        <Explode offset={[0, 380, 0]}>
          <mesh
            geometry={housing}
            position={[0, BASE.h + 12 + HOUSING.h / 2, HOUSING_Z]}
            castShadow
          >
            <Material preset="absGray" color="#55595f" roughness={0.42} clip cutColor="#33363a" />
          </mesh>
          {/* Release lock on the side of the cover. */}
          <mesh
            position={[HOUSING.w / 2 + 1, BASE.h + 220, HOUSING_Z]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[14, 14, 6, 24]} />
            <Material preset="brass" roughness={0.3} />
          </mesh>
          <Anchor
            name="operator"
            position={[-HOUSING.w / 2, BASE.h + HOUSING.h * 0.7, HOUSING_Z - HOUSING.d / 2]}
          />
        </Explode>
        {/* Inside: motor, reducer, capacitor, board, reed sensor. */}
        <mesh position={[-60, BASE.h + 12 + 90, HOUSING_Z + 30]}>
          <cylinderGeometry args={[55, 55, 180, 32]} />
          <Material preset="steel" color="#5b6066" roughness={0.5} roughnessMap={noise} />
        </mesh>
        <mesh position={[30, BASE.h + 12 + 220, PINION_Z]}>
          <boxGeometry args={[110, 90, 110]} />
          <Material preset="aluminum" roughness={0.5} roughnessMap={noise} />
        </mesh>
        <mesh position={[0, BASE.h + 12 + 200, PINION_Z]}>
          <cylinderGeometry args={[9, 9, RACK.y - BASE.h - 200, 16]} />
          <Material preset="steel" roughness={0.3} />
        </mesh>
        <mesh position={[85, BASE.h + 12 + 60, HOUSING_Z - 60]}>
          <cylinderGeometry args={[20, 20, 70, 24]} />
          <Material preset="absGray" color="#e8e4da" roughness={0.5} />
        </mesh>
        <group position={[-20, BASE.h + 12 + 150, HOUSING_Z - HOUSING.d / 2 + 30]}>
          <mesh>
            <boxGeometry args={[150, 100, 3]} />
            <Material preset="solderMask" />
          </mesh>
          {[
            [-45, 20, '#1c2a5c'],
            [10, 25, '#222'],
            [45, -20, '#d9c18a'],
            [-30, -25, '#2b2b2b'],
          ].map(([x, y, c]) => (
            <mesh key={`${x}`} position={[Number(x), Number(y), -8]}>
              <boxGeometry args={[24, 18, 14]} />
              <Material preset="absBlack" color={String(c)} roughness={0.5} />
            </mesh>
          ))}
          <Anchor name="board" position={[0, 50, -10]} />
        </group>
        <mesh position={[0, BASE.h + 12 + HOUSING.h - 20, RACK_PITCH_Z - 58]}>
          <boxGeometry args={[30, 24, 30]} />
          <Material preset="absBlack" color="#202226" roughness={0.5} />
        </mesh>
        {/* Pinion: turns exactly with the leaf. */}
        <group ref={pinionRef} position={[0, RACK.y + 1, PINION_Z]}>
          <mesh geometry={pinion}>
            <Material preset="steel" color="#a7abb0" roughness={0.32} />
          </mesh>
        </group>
        <Anchor name="pinion" position={[0, RACK.y + 30, PINION_Z - PINION_R]} />
      </group>

      {!motorOnly && (
        <>
          {/* Photocells across the opening, with the infrared beam. */}
          {[-1, 1].map((s) => (
            <group key={s} position={[s * CELL.x, 0, CELL.z]}>
              <mesh position={[0, 300, 0]}>
                <boxGeometry args={[70, 600, 70]} />
                <Material preset="aluminum" color="#9da1a6" roughness={0.5} />
              </mesh>
              <mesh position={[-s * 45, CELL.y, 0]}>
                <boxGeometry args={[30, 110, 60]} />
                <Material preset="absBlack" color="#2a2c30" roughness={0.4} />
              </mesh>
              <mesh position={[-s * 61, CELL.y + 10, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[18, 18, 3, 24]} />
                <Material preset="glass" color="#5a1010" roughness={0.1} />
              </mesh>
            </group>
          ))}
          <mesh
            position={[(-CELL.x + 60 + beamEnd) / 2, CELL.y + 10, CELL.z]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[4, 4, beamEnd + CELL.x - 60, 8]} />
            <meshBasicMaterial color="#ff3b30" transparent opacity={p.obstacle ? 0.85 : 0.35} />
          </mesh>
          <Anchor name="photocell" position={[CELL.x - 50, CELL.y + 80, CELL.z]} />
          {p.obstacle && (
            <group position={[0, 0, CELL.z]}>
              <mesh position={[0, 260, 0]}>
                <coneGeometry args={[150, 520, 32]} />
                <Material preset="absRed" color="#e8641c" roughness={0.6} />
              </mesh>
              <mesh position={[0, 15, 0]}>
                <boxGeometry args={[340, 30, 340]} />
                <Material preset="absBlack" color="#202020" roughness={0.8} />
              </mesh>
            </group>
          )}

          {/* Flashing lamp on the right pillar. */}
          <group position={[OPEN / 2 + PILLAR.w / 2, PILLAR.h, 0]}>
            <mesh position={[0, 20, 0]}>
              <boxGeometry args={[130, 40, 130]} />
              <Material preset="absBlack" color="#2a2b2e" roughness={0.5} />
            </mesh>
            <mesh ref={lampRef} position={[0, 40, 0]}>
              <sphereGeometry args={[60, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <Material
                preset="polycarbonate"
                color="#f0a020"
                emissive="#ffae00"
                emissiveIntensity={0}
                transparent
                opacity={0.85}
                roughness={0.25}
              />
            </mesh>
            <Anchor name="lamp" position={[0, 110, 0]} />
          </group>
        </>
      )}
    </Frame>
  );
}
