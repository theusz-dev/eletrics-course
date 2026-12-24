/**
 * Lesson 17.2: the staircase with a three-way switch at each end, the lamp
 * over the flight and the presence sensor at the landing. The person walks up
 * while the sensor sees someone.
 */
import { formatNumber } from '../core/format';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { Conduit, Pendant, Plant } from './_scene-furniture';
import { Person, Pickable, PilotLed, Room, Shadowed, Slab, Sun, skyColor } from './_scene-kit';
import { Material } from '../materials/Material';
import WallSwitch from './wall-switch';

export interface StaircaseProps {
  lamp?: number;
  low?: boolean;
  high?: boolean;
  presence?: boolean;
  /** Wires drawn over the wall, with the energized ones in colour. */
  wiring?: boolean;
}

const STEPS = 11;
const RISE = 175;
const RUN = 270;
const W = 4600;
const H = 4250;
const D = 1500;
/** First riser (x) and the upper floor. */
const X0 = -1150;
const TOP_Y = STEPS * RISE;
const TOP_X = X0 + (STEPS - 1) * RUN;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    lamp: Math.min(1, Math.max(0, Number(p.lamp) || 0)),
    low: p.low === true,
    high: p.high === true,
    presence: p.presence === true,
    wiring: p.wiring !== false,
  };
};

export const meta: PartMeta = {
  id: 'scene-staircase',
  label: 'Escada com interruptores paralelos e sensor',
  category: 'cenas',
  summary:
    'Escada com um interruptor paralelo embaixo, outro em cima, a lâmpada no meio e o sensor de presença no patamar, com o caminho dos fios na parede.',
  defaults: { lamp: 1, low: false, high: false, presence: false, wiring: true },
  controls: {
    lamp: { kind: 'number', label: 'Brilho da lâmpada', min: 0, max: 1, step: 0.05 },
    low: { kind: 'toggle', label: 'Interruptor de baixo' },
    high: { kind: 'toggle', label: 'Interruptor de cima' },
    presence: { kind: 'toggle', label: 'Sensor vê alguém' },
    wiring: { kind: 'toggle', label: 'Eletrodutos aparentes' },
  },
  annotations: [
    { at: [X0 - 420, 1230, -D / 2 + 30], text: 'Interruptor paralelo de baixo' },
    { at: [TOP_X + 460, TOP_Y + 1230, -D / 2 + 30], text: 'Interruptor paralelo de cima' },
    { at: [TOP_X + 60, TOP_Y + 1980, -D / 2 + 90], text: 'Sensor de presença no patamar' },
    { at: [250, H - 930, 0], text: 'Lâmpada de 12 W' },
  ],
  describe: (props) => {
    const p = resolve(props);
    const pos = (v: boolean) => (v ? 'para cima' : 'para baixo');
    return `Escada com a lâmpada ${p.lamp > 0.05 ? `acesa a ${formatNumber(Math.round(p.lamp * 100))} %` : 'apagada'}. Interruptor de baixo ${pos(p.low)}, de cima ${pos(p.high)}. O sensor ${p.presence ? 'vê uma pessoa subindo' : 'não vê ninguém'}.`;
  },
  view: [0.18, 0.2, 1],
  stage: (props) => ({
    environment: 'interno',
    environmentIntensity: 0.13 + 0.22 * resolve(props).lamp,
    background: skyColor(0.1),
    surface: false,
    margin: 0.92,
  }),
};

function Sensor({ position, active }: { position: Vec3; active: boolean }) {
  return (
    <group position={position}>
      <Slab size={[78, 118, 30]} position={[0, 0, 15]} radius={9} color="#f1f0ec" roughness={0.4} />
      <mesh position={[0, -8, 26]} scale={[1, 1, 0.75]}>
        <sphereGeometry args={[27, 32, 20]} />
        <Material color="#f7f7f4" roughness={0.5} transmission={0} />
      </mesh>
      <PilotLed position={[0, 38, 31]} on={active} color="#ff3a20" size={7} />
    </group>
  );
}

export default function Staircase(props: StaircaseProps) {
  const p = resolve(props as PartProps);
  const wallZ = -D / 2;
  const lowX = X0 - 420;
  const highX = TOP_X + 460;
  const lampX = 250;
  const pipe = wallZ + 11;
  const climb = 5;
  return (
    <Shadowed>
      <Room size={[W, H, D]} floor="porcelanato" wallColor="#efe4d0" sideColor="#e3d6bf">
        <Slab size={[W + 90, 90, D + 90]} position={[-45, H + 45, -45]} finish="reboco" />
        {/* Flight: solid steps with a wooden tread. */}
        {Array.from({ length: STEPS - 1 }, (_, i) => (
          <group key={i} position={[X0 + i * RUN + RUN / 2, 0, -150]}>
            <Slab
              size={[RUN, (i + 1) * RISE - 30, 1000]}
              position={[0, ((i + 1) * RISE - 30) / 2, -100]}
              finish="reboco"
              color="#f4efe6"
            />
            <Slab
              size={[RUN + 28, 30, 1020]}
              position={[-14, (i + 1) * RISE - 15, -95]}
              radius={8}
              finish="madeira"
              color="#c08a5c"
              turn
            />
          </group>
        ))}
        {/* Landing. */}
        <Slab
          size={[W / 2 - TOP_X, TOP_Y - 30, 1200]}
          position={[(W / 2 + TOP_X) / 2, (TOP_Y - 30) / 2, wallZ + 600]}
          finish="reboco"
          color="#f4efe6"
        />
        <Slab
          size={[W / 2 - TOP_X + 28, 30, 1220]}
          position={[(W / 2 + TOP_X) / 2 - 14, TOP_Y - 15, wallZ + 610]}
          radius={8}
          finish="tacos"
        />
        {/* Handrail along the wall. */}
        <mesh
          position={[(X0 + TOP_X) / 2, TOP_Y / 2 + 900, wallZ + 70]}
          rotation={[0, 0, Math.PI / 2 + Math.atan2(TOP_Y, TOP_X - X0)]}
        >
          <cylinderGeometry args={[20, 20, Math.hypot(TOP_X - X0, TOP_Y) + 200, 24]} />
          <Material preset="steel" roughness={0.28} />
        </mesh>
        <Plant position={[-W / 2 + 330, 0, wallZ + 330]} h={950} />

        {p.wiring && (
          <>
            <Conduit
              points={[
                [lowX, 1240, pipe],
                [lowX, H - 160, pipe],
                [highX, H - 160, pipe],
                [highX, TOP_Y + 1240, pipe],
              ]}
            />
            <Conduit
              points={[
                [lampX, H - 160, pipe],
                [lampX, H - 12, pipe],
                [lampX, H - 12, 0],
              ]}
            />
            <Conduit
              points={[
                [TOP_X + 60, H - 160, pipe],
                [TOP_X + 60, TOP_Y + 1990, pipe],
              ]}
            />
          </>
        )}

        <Pickable id="S1" hit={{ at: [lowX, 1210, wallZ + 40], size: [300, 320, 70] }}>
          <group position={[lowX, 1150, wallZ + 2]}>
            <WallSwitch kind="paralelo" on={p.low} />
          </group>
        </Pickable>
        <Pickable id="S2" hit={{ at: [highX, TOP_Y + 1210, wallZ + 40], size: [300, 320, 70] }}>
          <group position={[highX, TOP_Y + 1150, wallZ + 2]}>
            <WallSwitch kind="paralelo" on={p.high} />
          </group>
        </Pickable>
        <Pickable
          id="PS"
          hit={{ at: [TOP_X + 60, TOP_Y + 1930, wallZ + 40], size: [260, 280, 90] }}
        >
          <Sensor position={[TOP_X + 60, TOP_Y + 1930, wallZ]} active={p.presence} />
        </Pickable>
        <Pendant position={[lampX, H, 0]} drop={620} brightness={p.lamp} reach={1900} level={2.6} />
        {p.presence && (
          <Person
            position={[X0 + climb * RUN + 330, (climb + 1) * RISE - RISE, -160]}
            heading={Math.PI / 2}
            walked={330}
            stride={1}
          />
        )}
      </Room>
      <Sun
        from={[-1800, 5200, 5200]}
        target={[0, 1600, 0]}
        radius={3700}
        intensity={0.35}
        color="#9db7e8"
      />
    </Shadowed>
  );
}
