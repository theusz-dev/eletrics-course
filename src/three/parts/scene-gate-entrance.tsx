/**
 * Lessons 17.4: the pedestrian gate at the street, with the 12 V electric
 * lock and the door phone. Holding the button feeds the lock; with enough
 * current the latch slides back and the gate opens. The cable run from the
 * house shows in the wall conduit.
 */
import { useRef } from 'react';
import { BoxGeometry, type Group } from 'three';
import { formatNumber } from '../core/format';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';
import { merge } from './_power-shared';
import { Conduit, Plant } from './_scene-furniture';
import { Person, Pickable, PilotLed, Shadowed, Slab, Sun, useGlide } from './_scene-kit';
import ElectricLock from './electric-lock';

export interface GateEntranceProps {
  /** Button held: the lock is fed. */
  energized?: boolean;
  /** The current is enough to pull the latch. */
  open?: boolean;
  /** Current in the lock (A), shown on the gate. */
  current?: number;
}

const GATE = { w: 900, h: 2050 };

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    energized: p.energized === true,
    open: p.open === true,
    current: Math.max(0, Number(p.current) || 0),
  };
};

export const meta: PartMeta = {
  id: 'scene-gate-entrance',
  label: 'Portão social com fechadura elétrica',
  category: 'cenas',
  summary:
    'Portão de pedestre com fechadura elétrica de 12 V e porteiro eletrônico no muro: com corrente suficiente a lingueta recua e o portão abre.',
  defaults: { energized: false, open: false, current: 0 },
  controls: {
    energized: { kind: 'toggle', label: 'Botão do interfone apertado' },
    open: { kind: 'toggle', label: 'Corrente suficiente: abre' },
    current: { kind: 'number', label: 'Corrente', min: 0, max: 1.2, step: 0.05, unit: 'A' },
  },
  annotations: [
    { at: [GATE.w / 2 - 20, 1090, 90], text: 'Fechadura elétrica de 12 V' },
    { at: [880, 1420, 110], text: 'Porteiro eletrônico na rua' },
    { at: [1330, 700, 100], text: 'Eletroduto com o cabo até a casa' },
  ],
  describe: (props) => {
    const p = resolve(props);
    const amps = `${formatNumber(Number(p.current.toFixed(2)))} A`;
    if (!p.energized) return 'Portão social fechado, com a fechadura elétrica sem corrente.';
    return p.open
      ? `Botão apertado: ${amps} na fechadura, a lingueta recua e o portão abre.`
      : `Botão apertado: ${amps} na fechadura, pouco para puxar a lingueta. O portão continua fechado.`;
  },
  view: [-0.42, 0.24, 1],
  stage: {
    environment: 'externo',
    environmentIntensity: 0.75,
    background: '#bcd3e6',
    surface: false,
    margin: 0.95,
  },
};

function gateLeaf() {
  const parts: BoxGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number) =>
    parts.push(new BoxGeometry(w, h, d).translate(x, y, 0));
  const { w, h } = GATE;
  box(50, h, 40, 25, h / 2);
  box(50, h, 40, w - 25, h / 2);
  for (const y of [25, 920, h - 25]) box(w, 50, 40, w / 2, y);
  for (let x = 125; x < w - 60; x += 92) box(20, h - 60, 20, x, h / 2);
  return merge(parts);
}

function drawPanel(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = '#c9ccd0';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#4a4e54';
  for (let y = 0; y < 7; y++)
    for (let x = 0; x < 11; x++) {
      c.beginPath();
      c.arc(w * 0.2 + x * w * 0.06, h * 0.16 + y * h * 0.045, w * 0.017, 0, 7);
      c.fill();
    }
  fitText(c, 'PORTEIRO', w / 2, h * 0.92, w * 0.7, h * 0.055, { weight: 700, family: FONT_SANS });
}

function DoorPhone({ active }: { active: boolean }) {
  const face = useCanvasTexture(drawPanel, 'porteiro-v1', {
    width: 256,
    height: 440,
    fonts: [`700 40px ${FONT_SANS}`],
  });
  return (
    <group position={[880, 1380, 76]}>
      <Slab
        size={[122, 212, 46]}
        position={[0, 0, 22]}
        radius={8}
        color="#85898f"
        metalness={0.7}
        roughness={0.4}
      />
      <mesh position={[0, 0, 45.6]}>
        <planeGeometry args={[106, 196]} />
        <meshPhysicalMaterial map={face} metalness={0.35} roughness={0.45} />
      </mesh>
      <mesh position={[0, -38, 47]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[19, 21, 9, 40]} />
        <Material preset="chrome" roughness={0.2} />
      </mesh>
      <PilotLed position={[36, -38, 48]} on={active} color="#36d56a" size={8} />
    </group>
  );
}

export default function GateEntrance(props: GateEntranceProps) {
  const p = resolve(props as PartProps);
  const open = p.energized && p.open;
  const leaf = useDisposable(() => gateLeaf(), []);
  const hinge = useRef<Group>(null);
  useGlide(
    open ? 1 : 0,
    (v) => {
      if (hinge.current) hinge.current.rotation.y = 0.95 * v;
    },
    3,
  );
  const g = GATE;
  return (
    <Shadowed>
      <Slab size={[4100, 90, 1500]} position={[150, -45, 700]} finish="concreto" />
      <Slab size={[4100, 70, 1250]} position={[150, -55, -675]} finish="grama" />
      <Slab
        size={[1000, 82, 1250]}
        position={[0, -46, -675]}
        finish="porcelanato"
        color="#d8cdbb"
      />
      {/* Wall with a coping, and the gate posts. */}
      {[
        { x: -1180, w: 1240 },
        { x: 1360, w: 1680 },
      ].map((m) => (
        <group key={m.x} position={[m.x, 0, 0]}>
          <Slab size={[m.w, 2050, 150]} position={[0, 1025, 0]} finish="tijolo" />
          <Slab
            size={[m.w + 20, 60, 210]}
            position={[0, 2080, 0]}
            radius={6}
            finish="concreto"
            color="#e2ddd2"
          />
        </group>
      ))}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (g.w / 2 + 62), 0, 0]}>
          <Slab size={[110, 2330, 210]} position={[0, 1165, 0]} finish="reboco" color="#e9e0cf" />
          <Slab size={[170, 50, 270]} position={[0, 2350, 0]} radius={8} finish="concreto" />
        </group>
      ))}
      <group ref={hinge} position={[-g.w / 2, 30, 0]}>
        <mesh geometry={leaf}>
          <Material preset="steel" color="#2b3a35" metalness={0.45} roughness={0.45} />
        </mesh>
        {[300, 1750].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <cylinderGeometry args={[14, 14, 110, 20]} />
            <Material preset="steel" color="#5f6468" />
          </mesh>
        ))}
        <group position={[g.w - 66, 985, 22]} scale={1.25}>
          <ElectricLock energized={p.energized} latchIn={open} />
        </group>
      </group>
      <Pickable id="botao" hit={{ at: [880, 1380, 130], size: [260, 340, 60] }}>
        <DoorPhone active={p.energized} />
      </Pickable>
      <Conduit
        points={[
          [880, 1270, 88],
          [880, 700, 88],
          [2170, 700, 88],
        ]}
      />
      <Person
        position={[1290, 0, 520]}
        heading={Math.PI + 0.75}
        reach={p.energized && !open ? 0.75 : 0}
        shirt="#c58a2d"
      />
      <Plant position={[-1300, 0, 340]} h={950} />
      <Plant position={[1900, 0, 330]} h={760} />
      <Sun from={[-2600, 4600, 4200]} target={[0, 800, 0]} radius={3000} intensity={2.8} />
    </Shadowed>
  );
}
