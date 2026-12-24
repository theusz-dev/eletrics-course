/**
 * Staircase lit by one lamp and two three-way switches ("interruptores
 * paralelos"), one at the foot and one at the top: the place lesson 7.6 wires.
 * Ten steps of 17,5 × 28 cm (NBR 9050 range), the wall behind in plaster and
 * the switch plates of the kit drawn at 2.6 times their size so the keys can be
 * seen. The lamp lights the scene for real; a short circuit leaves it dark.
 */
import { BoxGeometry, type BufferGeometry } from 'three';
import { Anchor } from '../core/view';
import { Material } from '../materials/Material';
import { getNoiseTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';
import LampLed from './lamp-led';
import { merge } from './_power-shared';
import { AmbientLevel, RoundedBox, useWoodTexture } from './_lesson-scene-kit';
import WallSwitch from './wall-switch';

export interface StairLightsProps {
  /** Contact each switch rests on: 1 or 2. */
  p1?: number;
  p2?: number;
  lit?: boolean;
  /** Phase and neutral joined: the breaker trips and nothing lights. */
  short?: boolean;
}

const STEPS = 9;
const RISE = 175;
const RUN = 280;
const W = 900;
const X0 = -1500;
const TOP = STEPS * RISE;
const LANDING = 900;
const X_TOP = X0 + STEPS * RUN;
const X_END = X_TOP + LANDING;
const WALL_H = TOP + 2150;
const LAMP_X = -160;
const LAMP_Y = 3150;
const SWITCH_SCALE = 2.6;
const SWITCHES = [
  { x: X0 - 420, y: 1000 },
  { x: X_TOP + 480, y: TOP + 1000 },
] as const;

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const short = p.short === true;
  return {
    p1: Number(p.p1) === 2 ? 2 : 1,
    p2: Number(p.p2) === 2 ? 2 : 1,
    lit: p.lit === true && !short,
    short,
  };
};

const position = {
  kind: 'select' as const,
  options: [
    { value: 1, label: 'Comum no borne 1' },
    { value: 2, label: 'Comum no borne 2' },
  ],
};

export const meta: PartMeta = {
  id: 'stair-lights',
  label: 'Escada com dois interruptores',
  category: 'conexoes',
  summary:
    'Escada de uma casa com uma lâmpada e dois interruptores paralelos, um no pé e outro no alto.',
  defaults: { p1: 1, p2: 1, lit: true, short: false },
  controls: {
    p1: { ...position, label: 'Interruptor do pé da escada' },
    p2: { ...position, label: 'Interruptor do alto da escada' },
    lit: { kind: 'toggle', label: 'Lâmpada acesa' },
    short: { kind: 'toggle', label: 'Curto-circuito' },
  },
  annotations: [
    { at: [SWITCHES[0].x, SWITCHES[0].y + 260, 40], text: 'Interruptor 1, no pé da escada' },
    { at: [SWITCHES[1].x, SWITCHES[1].y + 260, 40], text: 'Interruptor 2, no alto da escada' },
    { at: [LAMP_X, LAMP_Y - 60, 420], text: 'Lâmpada comandada pelos dois' },
  ],
  describe: (props) => {
    const p = read(props);
    return `Escada à noite com um interruptor no pé (comum no borne ${p.p1}) e outro no alto (comum no borne ${p.p2}). ${p.short ? 'Curto-circuito: a lâmpada não acende.' : p.lit ? 'A lâmpada está acesa.' : 'A lâmpada está apagada.'}`;
  },
  view: [-0.28, 0.2, 1.35],
  stage: { margin: 1.08 },
  ground: 'nenhum',
};

export default function StairLights(props: StairLightsProps) {
  const p = read(props as PartProps);
  const noise = getNoiseTexture();
  const wood = useWoodTexture('#9b6a43');
  const floorLeft = X0 - 900;

  const risers = useDisposable(() => {
    const parts: BufferGeometry[] = [];
    for (let k = 0; k < STEPS; k++) {
      const h = (k + 1) * RISE - 30;
      parts.push(new BoxGeometry(RUN, h, W).translate(X0 + (k + 0.5) * RUN, h / 2, W / 2));
    }
    parts.push(
      new BoxGeometry(LANDING, TOP - 30, W).translate(X_TOP + LANDING / 2, TOP / 2 - 15, W / 2),
    );
    return merge(parts);
  }, []);

  return (
    <group position={[-(X0 - 900 + X_END) / 2, 0, -W / 2]}>
      <AmbientLevel level={p.lit ? 0.62 : 0.34} />

      {/* Floor, wall and skirting. */}
      <mesh position={[(floorLeft + X_END) / 2, -40, W / 2]} receiveShadow>
        <boxGeometry args={[X_END - floorLeft, 80, W]} />
        <Material preset="ceramicTan" color="#a39a8c" roughness={0.5} roughnessMap={noise} />
      </mesh>
      <mesh position={[(floorLeft + X_END) / 2, WALL_H / 2 - 80, -50]} receiveShadow>
        <boxGeometry args={[X_END - floorLeft, WALL_H, 100]} />
        <Material color="#e9dfcb" roughness={0.93} roughnessMap={noise} />
      </mesh>
      <mesh position={[(floorLeft + X0) / 2, 50, 8]}>
        <boxGeometry args={[X0 - floorLeft, 100, 16]} />
        <Material preset="absWhite" />
      </mesh>
      <mesh position={[(X_TOP + X_END) / 2, TOP + 50, 8]}>
        <boxGeometry args={[LANDING, 100, 16]} />
        <Material preset="absWhite" />
      </mesh>

      {/* Steps: painted risers and wooden treads with a nosing. */}
      <mesh geometry={risers} castShadow receiveShadow>
        <Material color="#f1ece1" roughness={0.8} roughnessMap={noise} />
      </mesh>
      {Array.from({ length: STEPS }, (_, k) => (
        <RoundedBox
          key={k}
          size={[RUN + 25, 32, W + 24]}
          radius={8}
          position={[X0 + (k + 0.5) * RUN - 12, (k + 1) * RISE - 16, W / 2 + 6]}
        >
          <Material color="#ffffff" map={wood} roughness={0.45} clearcoat={0.3} />
        </RoundedBox>
      ))}
      <RoundedBox
        size={[LANDING + 20, 32, W + 24]}
        radius={8}
        position={[X_TOP + LANDING / 2, TOP - 15, W / 2 + 6]}
      >
        <Material color="#ffffff" map={wood} roughness={0.45} clearcoat={0.3} />
      </RoundedBox>

      {/* Handrail on the wall. */}
      <group
        position={[(X0 + X_TOP) / 2, TOP / 2 + 940, 75]}
        rotation={[0, 0, Math.atan2(RISE, RUN)]}
      >
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <capsuleGeometry args={[23, Math.hypot(STEPS * RUN, TOP) - 260, 8, 20]} />
          <Material color="#7a4a2a" roughness={0.38} clearcoat={0.5} />
        </mesh>
        {[-1100, 0, 1100].map((x) => (
          <mesh key={x} position={[x, -20, -38]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[9, 9, 76, 16]} />
            <Material preset="brushedAluminum" />
          </mesh>
        ))}
      </group>

      {/* Switches, enlarged. */}
      {SWITCHES.map((s, i) => (
        <group key={s.x} position={[s.x, s.y, 2]} scale={SWITCH_SCALE}>
          <WallSwitch kind="paralelo" on={(i === 0 ? p.p1 : p.p2) === 1} />
          <Anchor name={`interruptor-${i + 1}`} position={[0, 120, 10]} />
        </group>
      ))}

      {/* Lamp on an arm from the wall. */}
      <group position={[LAMP_X, LAMP_Y, 0]}>
        <mesh position={[0, 0, 10]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[60, 60, 24, 40]} />
          <Material preset="brass" />
        </mesh>
        <mesh position={[0, 0, 200]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[12, 12, 380, 20]} />
          <Material preset="brass" />
        </mesh>
        <mesh position={[0, -28, 390]} castShadow>
          <cylinderGeometry args={[34, 40, 80, 32]} />
          <Material preset="absBlack" />
        </mesh>
        <group position={[0, -60, 390]} rotation={[Math.PI, 0, 0]} scale={2}>
          <LampLed watts={9} brightness={p.lit ? 1 : 0} colorTemperature={2700} />
        </group>
        <pointLight
          position={[0, -300, 520]}
          color="#ffd7a0"
          intensity={p.lit ? 9e6 : 0}
          distance={9000}
          decay={2}
        />
      </group>
    </group>
  );
}
