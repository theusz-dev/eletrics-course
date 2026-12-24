/**
 * Faraday's experiment on the bench: a cylinder magnet on a wooden rod goes
 * in and out of a coil wound on an acrylic tube; a centre-zero galvanometer
 * and two LEDs in antiparallel show the induced voltage. The voltage comes
 * from the same model as lesson 5.3 (src/lessons/m05/inducao.ts), with the
 * motion shown 12 times slower than it is.
 */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type RefObject } from 'react';
import type { Group, MeshPhysicalMaterial } from 'three';
import { emf, MAGNETS, type MagnetKind } from '../../lessons/m05/inducao';
import { formatNumber } from '../core/format';
import { damp, useReducedMotion } from '../core/motion';
import { GLOW } from '../fx/glow';
import { Material } from '../materials/Material';
import { FONT_SANS, useCanvasTexture } from '../materials/textures';
import { tube } from '../shapes/geometry';
import { useDisposable, Wire } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { ClearGlass, HelixCurve } from './_power-shared';

export interface MagnetCoilProps {
  /** The magnet goes back and forth by itself. */
  moving?: boolean;
  /** Top speed of the magnet through the coil (m/s). */
  speed?: number;
  /** Where the magnet stands when it is not moving by itself (mm from the centre). */
  position?: number;
  turns?: number;
  magnet?: MagnetKind;
  /** The south pole goes first instead of the north. */
  flipped?: boolean;
}

/** The motion is drawn this many times slower. */
const SLOW = 12;
const AXIS_Y = 38;
const TUBE_R = 9;
const COIL_W = 20;
/** Travel of the magnet to each side (mm). */
const TRAVEL = 42;
/** Voltage of a full deflection of the needle. */
const FULL_SCALE = 5;
const NEEDLE_MAX = (52 * Math.PI) / 180;
const LED_ON = 1.8;
const METER: Vec3 = [-42, 4, 42];
const LEDS: Vec3 = [38, 4, 42];

const clampTurns = (p: PartProps) =>
  Math.round(Math.min(Math.max(Number(p.turns) || 500, 100), 1000));

export const meta: PartMeta = {
  id: 'magnet-coil',
  label: 'Ímã e bobina',
  category: 'magnetismo',
  summary:
    'O experimento de Faraday: um ímã entra e sai de uma bobina, e o galvanômetro e os LEDs mostram a tensão induzida.',
  defaults: {
    moving: true,
    speed: 1.5,
    position: -40,
    turns: 1000,
    magnet: 'neodimio',
    flipped: false,
  },
  controls: {
    moving: { kind: 'toggle', label: 'Ímã em movimento' },
    speed: { kind: 'number', label: 'Velocidade', min: 0.2, max: 2, step: 0.1, unit: 'm/s' },
    position: {
      kind: 'number',
      label: 'Posição do ímã parado',
      min: -TRAVEL,
      max: TRAVEL,
      step: 1,
      unit: 'mm',
    },
    turns: { kind: 'number', label: 'Espiras', min: 100, max: 1000, step: 100 },
    magnet: {
      kind: 'select',
      label: 'Ímã',
      options: Object.entries(MAGNETS).map(([value, m]) => ({ value, label: m.label })),
    },
    flipped: { kind: 'toggle', label: 'Virar o ímã' },
  },
  annotations: [
    { at: [0, AXIS_Y + 14, 0], text: 'Bobina de fio esmaltado' },
    { at: [0, AXIS_Y, 0], text: 'Ímã: vermelho é o polo norte' },
    { at: [METER[0], 26, METER[2]], text: 'Galvanômetro com zero no meio' },
    { at: [LEDS[0], 17, LEDS[2]], text: 'Dois LEDs invertidos: cada um acende num sentido' },
  ],
  describe: (p) => {
    const magnet = MAGNETS[p.magnet === 'ferrite' ? 'ferrite' : 'neodimio'].label.toLowerCase();
    const set = `bobina de ${formatNumber(clampTurns(p), 4)} espiras e ímã de ${magnet}`;
    return p.moving
      ? `Experimento de indução com ${set}: o ímã vai e volta a até ${formatNumber(Number(p.speed))} m/s, e o ponteiro do galvanômetro balança para os dois lados. Movimento em câmera lenta.`
      : `Experimento de indução com ${set}: o ímã está parado e o galvanômetro marca zero.`;
  },
  view: [0.12, 0.62, 1.5],
  animated: true,
};

export default function MagnetCoil(props: MagnetCoilProps) {
  const p = { ...meta.defaults, ...props } as Required<MagnetCoilProps>;
  const reduced = useReducedMotion();
  const turns = clampTurns(p as unknown as PartProps);
  const moment = MAGNETS[p.magnet === 'ferrite' ? 'ferrite' : 'neodimio'].moment;
  const magnet = useRef<Group>(null);
  const needle = useRef<Group>(null);
  const red = useRef<MeshPhysicalMaterial>(null);
  const green = useRef<MeshPhysicalMaterial>(null);
  const state = useRef({ phase: -0.55, x: null as number | null, needle: 0 });

  const layers = Math.max(1, Math.round(turns / 200));
  const coilR = TUBE_R + 0.6 + layers * 0.75;
  const winding = useDisposable(() => {
    // The outer layer, wire by wire; the ones under it only add thickness.
    const wire = 0.62;
    const n = Math.floor(COIL_W / wire);
    return tube(new HelixCurve(coilR - wire / 2, wire, n), wire / 2, {
      radial: 7,
      segments: n * 26,
    });
  }, [coilR]);

  useFrame((_, delta) => {
    const s = state.current;
    const dt = Math.min(delta, 0.05);
    const moving = p.moving && !reduced;
    const before = s.x;
    if (moving) {
      s.phase += ((Number(p.speed) * 1000) / TRAVEL / SLOW) * dt;
      const goal = TRAVEL * Math.sin(s.phase);
      // Joins the swing smoothly after standing still.
      s.x = before === null ? goal : damp(before, goal, 14, dt);
    } else {
      s.x = before === null ? Number(p.position) : damp(before, Number(p.position), 5, dt);
    }
    if (magnet.current) magnet.current.position.x = s.x;
    const u = before === null || dt === 0 ? 0 : (((s.x - before) / dt) * SLOW) / 1000;
    const v = emf(turns, s.x / 1000, u, p.flipped ? -moment : moment);
    s.needle = damp(s.needle, Math.max(-1, Math.min(1, v / FULL_SCALE)), 22, dt);
    if (needle.current) needle.current.rotation.z = -s.needle * NEEDLE_MAX;
    const shine = (volts: number) => Math.min(1, Math.max(0, (volts - LED_ON) / 1.2));
    if (red.current) red.current.emissiveIntensity = shine(v) * GLOW;
    if (green.current) green.current.emissiveIntensity = shine(-v) * GLOW * 0.7;
  });

  const wires = useMemo((): { points: Vec3[]; color: string }[] => {
    const front = coilR + 1;
    return [
      {
        points: [
          [-COIL_W / 2, AXIS_Y - coilR + 1, 3],
          [-14, 12, front],
          [-22, 5, 26],
          [METER[0] + 12, 5.2, METER[2] - 12],
          [METER[0] + 10, 9, METER[2] - 9],
        ],
        color: '#c4211b',
      },
      {
        points: [
          [COIL_W / 2, AXIS_Y - coilR + 1, 3],
          [8, 12, front],
          [0, 5, 30],
          [METER[0] + 26, 5.2, METER[2] - 4],
          [METER[0] + 19, 9, METER[2] - 9],
        ],
        color: '#1d1d20',
      },
      {
        points: [
          [-10, 5, 38],
          [4, 5, 44],
          [LEDS[0] - 15, 5.2, LEDS[2] + 2],
          [LEDS[0] - 9, 8, LEDS[2] + 2],
        ],
        color: '#1d1d20',
      },
      {
        points: [
          [-20, 5, 27],
          [6, 5, 32],
          [LEDS[0] - 15, 5.2, LEDS[2] - 3],
          [LEDS[0] - 9, 8, LEDS[2] - 3],
        ],
        color: '#c4211b',
      },
    ];
  }, [coilR]);

  return (
    <group>
      {/* Base board and the two supports of the tube. */}
      <mesh position={[0, 2, 18]}>
        <boxGeometry args={[150, 4, 92]} />
        <Material preset="absWhite" color="#8b9096" />
      </mesh>
      {[-38, 38].map((x) => (
        <group key={x} position={[x, 4, 0]}>
          <mesh position={[0, 13, 0]}>
            <boxGeometry args={[6, 26, 16]} />
            <Material preset="absBlack" color="#2b2d31" />
          </mesh>
          <mesh position={[0, AXIS_Y - 4, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[TUBE_R + 1.2, 1.6, 14, 40]} />
            <Material preset="absBlack" color="#2b2d31" />
          </mesh>
        </group>
      ))}

      <group position={[0, AXIS_Y, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[TUBE_R, TUBE_R, 104, 56, 1, true]} />
          <ClearGlass roughness={0.015} color="#dff0ff" />
        </mesh>
        {/* The magnet on its rod. */}
        <group ref={magnet}>
          <group rotation={[0, p.flipped ? Math.PI : 0, 0]}>
            <mesh position={[5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[6.6, 6.6, 10, 40]} />
              <Material preset="absRed" color="#c8201d" />
            </mesh>
            <mesh position={[-5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[6.6, 6.6, 10, 40]} />
              <Material preset="absBlack" color="#1f5fb8" />
            </mesh>
          </group>
          <mesh position={[-52, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[1.8, 1.8, 84, 20]} />
            <Material color="#c49a62" roughness={0.7} />
          </mesh>
          <mesh position={[-96, 0, 0]}>
            <sphereGeometry args={[4.2, 28, 20]} />
            <Material color="#a87b45" roughness={0.6} />
          </mesh>
        </group>
        {/* The coil: flanges, body of the winding and its outer layer. */}
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * (COIL_W / 2 + 1), 0, 0]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[TUBE_R + 6.4, TUBE_R + 6.4, 1.6, 56]} />
            <Material preset="absBlack" />
          </mesh>
        ))}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[coilR - 0.5, coilR - 0.5, COIL_W, 56, 1, true]} />
          <Material preset="magnetWire" />
        </mesh>
        <mesh geometry={winding} position={[COIL_W / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <Material preset="magnetWire" />
        </mesh>
      </group>

      {wires.map((w, i) => (
        <Wire
          key={i}
          points={w.points}
          radius={0.9}
          bend={5}
          material={{ preset: 'pvc', color: w.color }}
        />
      ))}

      <Meter needle={needle} />

      {/* Two LEDs side by side, one turned against the other. */}
      <group position={LEDS}>
        <mesh position={[0, 2.5, 0]}>
          <boxGeometry args={[22, 5, 12]} />
          <Material preset="absBlack" color="#2b2d31" />
        </mesh>
        <Bulb x={-5} color="#ff2a1a" glow={red} />
        <Bulb x={5} color="#1fd64b" glow={green} />
      </group>
    </group>
  );
}

function Bulb({
  x,
  color,
  glow,
}: {
  x: number;
  color: string;
  glow: RefObject<MeshPhysicalMaterial | null>;
}) {
  return (
    <group position={[x, 5, 0]}>
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[3.3, 3.3, 1.2, 32]} />
        <Material preset="absBlack" color={color} />
      </mesh>
      <mesh position={[0, 4, 0]}>
        <capsuleGeometry args={[2.8, 4, 10, 32]} />
        <meshPhysicalMaterial
          ref={glow}
          color={color}
          emissive={color}
          emissiveIntensity={0}
          roughness={0.15}
          clearcoat={1}
          transparent
          opacity={0.85}
        />
      </mesh>
    </group>
  );
}

/** Centre-zero galvanometer: a sloped case with a printed scale and a needle. */
function Meter({ needle }: { needle: RefObject<Group | null> }) {
  const face = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#f6f3ea';
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h * 0.92;
      const r = h * 0.68;
      ctx.strokeStyle = '#17181b';
      ctx.fillStyle = '#17181b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, -Math.PI / 2 - NEEDLE_MAX, -Math.PI / 2 + NEEDLE_MAX);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${h * 0.1}px ${FONT_SANS}`;
      for (let i = -10; i <= 10; i++) {
        const a = -Math.PI / 2 + (i / 10) * NEEDLE_MAX;
        const big = i % 2 === 0;
        const r1 = r + h * (big ? 0.07 : 0.04);
        ctx.lineWidth = big ? 5 : 3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.stroke();
        if (i % 4 === 0 && Math.abs(i) <= 8)
          ctx.fillText(
            String(Math.abs(i / 2)),
            cx + Math.cos(a) * (r + h * 0.14),
            cy + Math.sin(a) * (r + h * 0.14),
          );
      }
      ctx.font = `800 ${h * 0.17}px ${FONT_SANS}`;
      ctx.fillText('V', cx + w * 0.13, h * 0.6);
      ctx.fillStyle = '#c4211b';
      ctx.fillText('−', w * 0.1, h * 0.86);
      ctx.fillText('+', w * 0.9, h * 0.86);
    },
    'galvanometro',
    { width: 720, height: 420 },
  );
  return (
    <group position={METER}>
      <group rotation={[-0.5, 0, 0]} position={[0, 7, 0]}>
        <mesh position={[0, 7, -5]}>
          <boxGeometry args={[52, 34, 9]} />
          <Material preset="absBlack" color="#23252a" />
        </mesh>
        <mesh position={[0, 7.5, -0.4]}>
          <planeGeometry args={[47, 27.4]} />
          <Material color="#ffffff" map={face} roughness={0.7} />
        </mesh>
        <group ref={needle} position={[0, -4, 0.35]}>
          <mesh position={[0, 9.5, 0]}>
            <boxGeometry args={[0.55, 19, 0.25]} />
            <Material preset="absRed" />
          </mesh>
        </group>
        <mesh position={[0, -4, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[2.4, 2.4, 1.2, 28]} />
          <Material preset="absBlack" />
        </mesh>
      </group>
      <mesh position={[0, 1.6, -9]}>
        <boxGeometry args={[46, 3.2, 16]} />
        <Material preset="absBlack" color="#23252a" />
      </mesh>
    </group>
  );
}
