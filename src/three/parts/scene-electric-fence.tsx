/**
 * Lesson 21.7: a house wall with a four-wire electric fence, the energizer on
 * the inner face, its own ground rod and the warning sign. The pulse runs out
 * along one wire and back along the next; a cut wire stops it. A branch or a
 * person on a ladder can touch the wires.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import type { Mesh } from 'three';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { Wire } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { Person, Pickable, PilotLed, Shadowed, Slab, Sun } from './_scene-kit';

export interface ElectricFenceProps {
  /** The top wire is whole. */
  intact?: boolean;
  /** A damp branch rests on the wires. */
  branch?: boolean;
  /** Someone on a ladder holds the wire. */
  person?: boolean;
  /** The ground rod is connected. */
  rod?: boolean;
  /** Pulse counter of the energizer: each new one runs along the wires. */
  pulses?: number;
  /** The fence alarm is on. */
  alarm?: boolean;
}

const WALL = { w: 3200, h: 2100, t: 160 };
const WIRE_Y = [2200, 2320, 2440, 2560];
const LEFT = -1500;
const RIGHT = 1500;
const CUT_X = 650;
/** Energizer, on the inner (front) face. */
const BOX: Vec3 = [-1150, 1500, WALL.t / 2 + 45];

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    intact: p.intact !== false,
    branch: p.branch === true,
    person: p.person === true,
    rod: p.rod !== false,
    pulses: Math.max(0, Number(p.pulses) || 0),
    alarm: p.alarm === true,
  };
};

export const meta: PartMeta = {
  id: 'scene-electric-fence',
  label: 'Cerca elétrica no muro',
  category: 'cenas',
  summary:
    'Muro com cerca elétrica de quatro fios em isoladores, eletrificador, haste de aterramento própria e placa de aviso.',
  defaults: {
    intact: true,
    branch: false,
    person: false,
    rod: true,
    pulses: 0,
    alarm: false,
  },
  controls: {
    intact: { kind: 'toggle', label: 'Fio de cima inteiro' },
    branch: { kind: 'toggle', label: 'Galho encostado' },
    person: { kind: 'toggle', label: 'Pessoa encostada' },
    rod: { kind: 'toggle', label: 'Haste de aterramento ligada' },
    pulses: { kind: 'number', label: 'Pulsos', min: 0, max: 100, step: 1 },
    alarm: { kind: 'toggle', label: 'Alarme da cerca' },
  },
  annotations: [
    { at: [200, 2560, 0], text: 'Fios da cerca, presos em isoladores' },
    { at: [BOX[0], BOX[1] + 170, BOX[2] + 40], text: 'Eletrificador' },
    { at: [-1420, 120, 330], text: 'Haste de aterramento própria da cerca' },
    { at: [-200, 2330, 40], text: 'Placa de aviso, visível dos dois lados' },
  ],
  describe: (props) => {
    const p = resolve(props);
    const state = [
      p.intact ? '' : 'o fio de cima está cortado',
      p.branch ? 'um galho encosta nos fios' : '',
      p.person ? 'uma pessoa numa escada encosta no fio' : '',
      p.rod ? '' : 'a haste de aterramento está desligada',
    ].filter(Boolean);
    return `Muro com cerca elétrica de quatro fios, eletrificador e haste de aterramento. ${
      state.length ? `Agora ${state.join(', ')}.` : 'A cerca está inteira.'
    }${p.alarm ? ' O alarme da cerca está disparado.' : ''}`;
  },
  view: [0.22, 0.2, 1],
  stage: {
    environment: 'externo',
    environmentIntensity: 0.75,
    background: '#bcd3e6',
    surface: false,
    margin: 0.95,
  },
};

function Cable({
  points,
  radius = 6,
  color = '#c9ccd0',
}: {
  points: Vec3[];
  radius?: number;
  color?: string;
}) {
  return (
    <Wire points={points} radius={radius} material={{ preset: 'steel', color, roughness: 0.35 }} />
  );
}

function sign(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = '#f7c600';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#111';
  c.beginPath();
  const bolt: [number, number][] = [
    [0.17, 0.14],
    [0.07, 0.56],
    [0.14, 0.56],
    [0.09, 0.88],
    [0.27, 0.4],
    [0.19, 0.4],
    [0.26, 0.14],
  ];
  bolt.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h)));
  c.fill();
  fitText(c, 'PERIGO', w * 0.64, h * 0.34, w * 0.62, h * 0.3, { weight: 800, family: FONT_SANS });
  fitText(c, 'CERCA ELÉTRICA', w * 0.64, h * 0.7, w * 0.64, h * 0.2, {
    weight: 700,
    family: FONT_SANS,
  });
}

/** The pulse: a bright bead that runs out on the top wire and back on the next. */
function Pulse({ count, intact }: { count: number; intact: boolean }) {
  const bead = useRef<Mesh>(null);
  const t = useRef(1);
  useEffect(() => {
    if (count > 0) t.current = 0;
  }, [count]);
  useFrame(({ invalidate }, dt) => {
    const m = bead.current;
    if (!m) return;
    if (t.current >= 1) {
      m.visible = false;
      return;
    }
    t.current = Math.min(1, t.current + Math.min(dt, 0.1) / 1.4);
    const out = t.current < 0.5;
    const k = out ? t.current * 2 : (t.current - 0.5) * 2;
    const x = out ? LEFT + (RIGHT - LEFT) * k : RIGHT - (RIGHT - LEFT) * k;
    m.visible = intact || (out && x < CUT_X);
    m.position.set(x, out ? WIRE_Y[3]! : WIRE_Y[2]!, 0);
    invalidate();
  });
  return (
    <mesh ref={bead} visible={false} userData={{ noShadow: true }}>
      <sphereGeometry args={[34, 20, 14]} />
      <meshBasicMaterial color="#8fe3ff" toneMapped={false} />
    </mesh>
  );
}

export default function ElectricFence(props: ElectricFenceProps) {
  const p = resolve(props as PartProps);
  const plate = useCanvasTexture(sign, 'placa-cerca-v1', {
    width: 512,
    height: 256,
    fonts: [`800 60px ${FONT_SANS}`],
  });
  const front = WALL.t / 2;
  return (
    <Shadowed>
      <Slab size={[4400, 90, 2400]} position={[0, -45, 300]} finish="concreto" />
      <Slab size={[4400, 92, 500]} position={[0, -44, 500]} finish="grama" />
      <Slab size={[WALL.w, WALL.h, WALL.t]} position={[0, WALL.h / 2, 0]} finish="reboco" />
      <Slab
        size={[WALL.w + 20, 50, WALL.t + 50]}
        position={[0, WALL.h + 25, 0]}
        finish="concreto"
      />
      {/* Posts with one isolator per wire. */}
      {[LEFT, -500, 350, RIGHT].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Slab size={[28, 500, 28]} position={[0, WALL.h + 300, -20]} color="#8d9298" />
          {WIRE_Y.map((y) => (
            <mesh key={y} position={[0, y, -4]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[18, 18, 34, 16]} />
              <Material preset="absBlack" />
            </mesh>
          ))}
        </group>
      ))}
      <Pickable id="fio" hit={{ at: [CUT_X, WIRE_Y[3]!, 30], size: [420, 110, 90] }}>
        {p.intact ? (
          <Cable
            points={[
              [LEFT, WIRE_Y[3]!, 0],
              [RIGHT, WIRE_Y[3]!, 0],
            ]}
          />
        ) : (
          <>
            <Cable
              points={[
                [LEFT, WIRE_Y[3]!, 0],
                [CUT_X - 60, WIRE_Y[3]!, 0],
                [CUT_X, WIRE_Y[3]! - 260, 60],
              ]}
            />
            <Cable
              points={[
                [CUT_X + 130, WIRE_Y[3]! - 200, 50],
                [CUT_X + 180, WIRE_Y[3]!, 0],
                [RIGHT, WIRE_Y[3]!, 0],
              ]}
            />
          </>
        )}
      </Pickable>
      {WIRE_Y.slice(0, 3).map((y) => (
        <Cable
          key={y}
          points={[
            [LEFT, y, 0],
            [RIGHT, y, 0],
          ]}
        />
      ))}
      <mesh position={[-200, 2320, 22]}>
        <planeGeometry args={[400, 200]} />
        <meshPhysicalMaterial map={plate} roughness={0.55} side={2} />
      </mesh>

      {/* Energizer, high-voltage cables up to the wires and the ground rod. */}
      <group position={BOX}>
        <Slab size={[300, 260, 90]} radius={18} color="#d9d6cc" roughness={0.45} />
        <PilotLed position={[-80, 60, 48]} on color="#36d56a" size={18} />
        <PilotLed position={[80, 60, 48]} on={p.alarm} color="#ff3a20" size={18} />
      </group>
      <Cable
        color="#b33a2a"
        radius={8}
        points={[
          [BOX[0] - 90, BOX[1] + 130, BOX[2]],
          [LEFT - 40, 2050, front + 40],
          [LEFT - 40, WIRE_Y[3]!, 40],
          [LEFT, WIRE_Y[3]!, 0],
        ]}
      />
      <Cable
        color="#2a2d31"
        radius={8}
        points={[
          [BOX[0] + 90, BOX[1] + 130, BOX[2]],
          [LEFT + 120, 2000, front + 40],
          [LEFT + 120, WIRE_Y[2]!, 40],
          [LEFT, WIRE_Y[2]!, 0],
        ]}
      />
      <Pickable id="haste" hit={{ at: [-1420, 260, 330], size: [280, 560, 200] }}>
        <mesh position={[-1420, 90, 330]}>
          <cylinderGeometry args={[14, 14, 200, 16]} />
          <Material preset="copper" />
        </mesh>
        <Cable
          color="#2f8f4e"
          radius={8}
          points={
            p.rod
              ? [
                  [BOX[0], BOX[1] - 130, BOX[2]],
                  [-1420, 1000, front + 40],
                  [-1420, 190, 330],
                ]
              : [
                  [BOX[0], BOX[1] - 130, BOX[2]],
                  [-1420, 1000, front + 40],
                  [-1280, 620, front + 60],
                ]
          }
        />
      </Pickable>

      <Pickable id="galho" hit={{ at: [1100, 2450, 120], size: [520, 460, 260] }}>
        {/* A tree behind the wall, leaning over when the branch touches. */}
        <group position={[1300, 0, -520]}>
          <mesh position={[0, 1100, 0]}>
            <cylinderGeometry args={[60, 90, 2200, 16]} />
            <Material color="#5b4330" roughness={0.95} />
          </mesh>
          <group position={[0, 2150, 0]} rotation={[p.branch ? 0.15 : -0.55, 0, 0]}>
            <Cable
              color="#5b4330"
              radius={24}
              points={[
                [0, 0, 0],
                [-120, 260, 260],
                [-260, 330, 540],
              ]}
            />
            {[
              [-260, 330, 540],
              [-170, 300, 400],
              [-300, 420, 450],
              [30, 260, 90],
            ].map(([x, y, z]) => (
              <mesh key={`${x}:${z}`} position={[x!, y!, z!]} scale={[1, 0.75, 1]}>
                <icosahedronGeometry args={[150, 1]} />
                <Material color="#4f7a33" roughness={0.9} />
              </mesh>
            ))}
          </group>
        </group>
      </Pickable>

      <Pickable id="pessoa" hit={{ at: [200, 1500, 520], size: [520, 1800, 420] }}>
        {p.person ? (
          <>
            {[-190, 190].map((x) => (
              <Slab
                key={x}
                size={[40, 1100, 40]}
                position={[200 + x, 520, 430]}
                rotation={[-0.2, 0, 0]}
                color="#a9abae"
                metalness={0.8}
              />
            ))}
            {[250, 500, 750, 950].map((y) => (
              <Slab
                key={y}
                size={[380, 26, 70]}
                position={[200, y, 430 - (y - 520) * 0.2]}
                color="#a9abae"
                metalness={0.8}
              />
            ))}
            <Person position={[200, 960, 350]} heading={Math.PI} reach={1} shirt="#4b4f58" />
          </>
        ) : null}
      </Pickable>

      <Pulse count={p.pulses} intact={p.intact} />
      <Sun from={[-2600, 5200, 4200]} target={[0, 1200, 0]} radius={3200} intensity={2.6} />
    </Shadowed>
  );
}
