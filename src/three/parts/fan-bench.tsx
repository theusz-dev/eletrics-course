/**
 * The fan controller on the bench (lessons 38.7 and 38.10): the study board,
 * an 80 × 80 × 25 mm axial fan (hole pitch 71,5 mm, seven blades, 4-wire
 * cable: GND, 12 V, tachometer and PWM, in the black/yellow/green/blue code of
 * computer fans) blowing over a finned heatsink, and the NTC thermistor held
 * to it that feeds the ADC.
 *
 * The blades turn with `rpm`; past a few turns a second a screen only shows
 * the wagon-wheel effect, so the visible speed saturates and the blades blur
 * into a disc, like they do to the eye.
 */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Shape,
  Vector2,
  type Group,
} from 'three';
import { Anchor } from '../core/view';
import { Material } from '../materials/Material';
import { FONT_MONO, FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { useDisposable, Wire } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { RoundedBox } from './_lesson-scene-kit';
import { mergeAll } from './_semi-geometry';
import { BarrelJack } from './_mcu-parts';
import CortexBoard, { cortexPin } from './cortex-board';
import ScrewTerminal from './screw-terminal';

export interface FanBenchProps {
  rpm?: number;
  /** Heatsink temperature (°C): past 45 °C it starts to glow in the eye of the thermal camera tint. */
  temperature?: number;
  led?: number;
  button?: boolean;
}

const SIZE = 80;
const DEPTH = 25;
const HOLE = 71.5;
const BORE = 76;
const HUB = 19;
const BLADES = 7;
const FAN_AT: Vec3 = [66, 0, -8];
const FAN_TURN = -0.62;
const BOARD_AT: Vec3 = [-34, 0, 12];
const SINK_AT: Vec3 = [44, 0, 34];

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    rpm: Math.max(0, Number(p.rpm) || 0),
    temperature: Number(p.temperature) || 25,
    led: Number(p.led) || 0,
    button: p.button === true,
  };
};

export const meta: PartMeta = {
  id: 'fan-bench',
  label: 'Bancada da ventoinha',
  category: 'placas',
  summary:
    'A placa de estudo controlando uma ventoinha de quatro fios que sopra sobre um dissipador, com um termistor NTC medindo a temperatura.',
  defaults: { rpm: 1200, temperature: 30, led: 1, button: false },
  controls: {
    rpm: { kind: 'number', label: 'Rotação', min: 0, max: 3000, step: 50, unit: 'rpm' },
    temperature: { kind: 'number', label: 'Temperatura', min: 20, max: 80, step: 1, unit: '°C' },
  },
  annotations: [
    { at: [0, 0, 0], anchor: 'fb-fan', text: 'Ventoinha de 80 mm com quatro fios' },
    {
      at: [0, 0, 0],
      anchor: 'fb-cable',
      text: 'Preto: GND. Amarelo: 12 V. Verde: tacômetro. Azul: PWM',
    },
    { at: [0, 0, 0], anchor: 'fb-ntc', text: 'Termistor NTC preso ao dissipador: vai para o ADC' },
    {
      at: [0, 0, 0],
      anchor: 'fb-board',
      text: 'Placa de estudo: lê a temperatura e comanda o PWM',
    },
  ],
  describe: (props) => {
    const p = resolve(props);
    return `Bancada com a placa de estudo ligada a uma ventoinha de 80 mm que sopra num dissipador de alumínio a ${Math.round(p.temperature)} °C. ${p.rpm > 0 ? `A ventoinha gira a ${Math.round(p.rpm)} rpm.` : 'A ventoinha está parada.'}`;
  },
  view: [-0.28, 0.72, 1],
  stage: { surface: 'tapete', margin: 1 },
  animated: (props) => resolve(props).rpm > 0,
};

const WIRES: { color: string; pin: string; lane: number }[] = [
  { color: '#2f9a4b', pin: 'PA0', lane: 2 },
  { color: '#2c63cf', pin: 'PA5', lane: 3 },
];

const onBoard = (pin: string): Vec3 => {
  const [x, y, z] = cortexPin(pin);
  return [x + BOARD_AT[0], y, z + BOARD_AT[2]];
};

export default function FanBench(props: FanBenchProps) {
  const p = resolve(props as PartProps);
  const heat = Math.min(1, Math.max(0, (p.temperature - 30) / 45));
  return (
    <group>
      <group position={BOARD_AT}>
        <CortexBoard led={p.led} button={p.button} />
        <Anchor name="fb-board" position={[12, 6, 0]} />
      </group>
      <group position={FAN_AT} rotation={[0, FAN_TURN, 0]}>
        <Fan rpm={p.rpm} />
        <Anchor name="fb-fan" position={[22, 72, DEPTH / 2]} />
      </group>
      {WIRES.map((w) => (
        <FanWire key={w.pin} {...w} />
      ))}
      <FanSupply />
      <Anchor name="fb-cable" position={[18, 20, -36]} />
      <group position={SINK_AT} rotation={[0, FAN_TURN, 0]}>
        <Heatsink heat={heat} />
      </group>
      <NtcLeads />
    </group>
  );
}

function FanWire({ color, pin, lane }: { color: string; pin: string; lane: number }) {
  const points = useMemo<Vec3[]>(() => {
    const [x, y, z] = onBoard(pin);
    return [
      [FAN_AT[0] - 30 + lane * 0.5, 9 + lane * 1.4, FAN_AT[2] - 26],
      [FAN_AT[0] - 38, 5 + lane * 1.3, FAN_AT[2] - 34 - lane],
      [x + 22, 10 + lane * 2, z - 20 - lane * 2],
      [x + 5, y + 20, z - 9 - lane],
      [x, y + 15, z],
      [x, y + 9, z],
    ];
  }, [pin, lane]);
  const [x, y, z] = onBoard(pin);
  return (
    <group>
      <Wire points={points} radius={0.62} smooth material={{ preset: 'pvc', color }} />
      <mesh position={[x, y + 5, z]}>
        <boxGeometry args={[2.4, 10, 2.4]} />
        <Material preset="absBlack" />
      </mesh>
    </group>
  );
}

const SUPPLY_AT: Vec3 = [4, 0, -58];

/** Plug adapter of the 12 V supply: barrel jack and a two-way screw terminal. */
function FanSupply() {
  const way = (k: number): Vec3 => [SUPPLY_AT[0] + 13, 4, SUPPLY_AT[2] + k * 2.54];
  const ground = onBoard('GND');
  return (
    <group>
      <group position={SUPPLY_AT}>
        <group position={[-3, 0, 0]}>
          <BarrelJack />
        </group>
        <group position={[7.5, -3.3, 0]} rotation={[0, Math.PI / 2, 0]}>
          <ScrewTerminal ways={2} pitch={5.08} color="verde" screwTurns={0} />
        </group>
        <Anchor name="fb-supply" position={[7, 11, 0]} />
      </group>
      <Wire
        points={[
          [SUPPLY_AT[0] - 10, 6.4, SUPPLY_AT[2]],
          [SUPPLY_AT[0] - 26, 6, SUPPLY_AT[2] - 1],
          [SUPPLY_AT[0] - 48, 2, SUPPLY_AT[2] - 6],
          [SUPPLY_AT[0] - 74, 2, SUPPLY_AT[2] - 2],
        ]}
        radius={1.9}
        smooth
        material={{ preset: 'pvc', color: '#202124' }}
      />
      <mesh position={[SUPPLY_AT[0] - 15, 6.4, SUPPLY_AT[2]]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[4.6, 3.4, 12, 32]} />
        <Material preset="absBlack" />
      </mesh>
      {[
        { k: 1, color: '#e5b21c', lane: 1 },
        { k: -1, color: '#1b1b1d', lane: 0 },
      ].map(({ k, color, lane }) => (
        <Wire
          key={k}
          points={[
            [FAN_AT[0] - 30 + lane * 0.5, 9 + lane * 1.4, FAN_AT[2] - 26],
            [FAN_AT[0] - 36, 5 + lane, FAN_AT[2] - 36],
            add(way(k), [12, 0, 1]),
            way(k),
          ]}
          radius={0.62}
          smooth
          material={{ preset: 'pvc', color }}
        />
      ))}
      <Wire
        points={[
          way(-1),
          add(way(-1), [7, 2, -4]),
          add(way(-1), [-6, 26, 6]),
          [ground[0] + 2, ground[1] + 22, ground[2] - 8],
          [ground[0], ground[1] + 9, ground[2]],
        ]}
        radius={0.62}
        smooth
        material={{ preset: 'pvc', color: '#1b1b1d' }}
      />
      <mesh position={[ground[0], ground[1] + 5, ground[2]]}>
        <boxGeometry args={[2.4, 10, 2.4]} />
        <Material preset="absBlack" />
      </mesh>
    </group>
  );
}

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

function NtcLeads() {
  const tip: Vec3 = [SINK_AT[0] - 8, 20.5, SINK_AT[2] + 6];
  const ends = ['PA1', '3V3'].map(onBoard);
  return (
    <group>
      <mesh position={tip} scale={[1, 0.8, 1]}>
        <sphereGeometry args={[2, 24, 16]} />
        <Material preset="epoxyBlack" color="#22242a" roughness={0.3} clearcoat={0.7} />
      </mesh>
      <mesh position={[tip[0] + 3, tip[1] - 0.6, tip[2] - 2]} rotation={[0, 0.6, 0]}>
        <boxGeometry args={[14, 0.12, 5]} />
        <Material preset="aluminum" color="#d9a544" roughness={0.35} metalness={0.35} />
      </mesh>
      <Anchor name="fb-ntc" position={[tip[0], tip[1] + 2, tip[2]]} />
      {ends.map(([x, y, z], i) => (
        <group key={i}>
          <Wire
            points={[
              [tip[0] - 1, tip[1] + (i ? 0.6 : -0.4), tip[2] + (i ? 0.5 : -0.5)],
              [tip[0] - 12, tip[1] + 7 + i * 2, tip[2] - 3 - i * 3],
              [x + 20, y + 24 + i * 5, z + 12 - i * 3],
              [x + 1, y + 20 + i * 2, z + 2],
              [x, y + 9, z],
            ]}
            radius={0.55}
            smooth
            material={{ preset: 'pvc', color: i ? '#c8302a' : '#e9e7e0' }}
          />
          <mesh position={[x, y + 5, z]}>
            <boxGeometry args={[2.4, 10, 2.4]} />
            <Material preset="absBlack" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Heatsink({ heat }: { heat: number }) {
  const geometry = useDisposable(() => {
    const s = new Shape();
    const w = 40;
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    const n = 11;
    const pitch = w / n;
    for (let i = n - 1; i >= 0; i--) {
      const x = -w / 2 + i * pitch;
      s.lineTo(x + pitch, 20);
      s.lineTo(x + pitch - 1.3, 20);
      s.lineTo(x + pitch - 1.5, 4);
      s.lineTo(x + 0.02, 4);
    }
    s.lineTo(-w / 2, 20);
    s.closePath();
    const g = new ExtrudeGeometry(s, {
      depth: 29.6,
      bevelEnabled: true,
      bevelSize: 0.15,
      bevelThickness: 0.2,
      bevelSegments: 2,
    });
    return g.translate(0, 0, -14.8);
  }, []);
  return (
    <mesh geometry={geometry}>
      <Material
        preset="brushedAluminum"
        color="#b9bec4"
        emissive="#ff3a12"
        emissiveIntensity={heat * heat * 0.55}
      />
    </mesh>
  );
}

// ---------------------------------------------------------------------------

/** The fan, standing on its edge, blowing towards +Z. */
function Fan({ rpm }: { rpm: number }) {
  const rotor = useRef<Group>(null);
  const speed = useRef(0);
  const frame = useDisposable(() => {
    const outline = (r: number) => {
      const s = new Shape();
      const h = SIZE / 2;
      s.moveTo(-h + r, -h);
      s.lineTo(h - r, -h);
      s.absarc(h - r, -h + r, r, -Math.PI / 2, 0, false);
      s.lineTo(h, h - r);
      s.absarc(h - r, h - r, r, 0, Math.PI / 2, false);
      s.lineTo(-h + r, h);
      s.absarc(-h + r, h - r, r, Math.PI / 2, Math.PI, false);
      s.lineTo(-h, -h + r);
      s.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
      const bore = new Path();
      bore.absarc(0, 0, BORE / 2, 0, Math.PI * 2, true);
      s.holes.push(bore);
      for (const x of [-1, 1])
        for (const y of [-1, 1]) {
          const hole = new Path();
          hole.absarc((x * HOLE) / 2, (y * HOLE) / 2, 2.2, 0, Math.PI * 2, true);
          s.holes.push(hole);
        }
      return s;
    };
    const flange = (z: number) =>
      new ExtrudeGeometry(outline(5), {
        depth: 2.8,
        bevelEnabled: true,
        bevelSize: 0.3,
        bevelThickness: 0.35,
        bevelOffset: -0.3,
        bevelSegments: 3,
        curveSegments: 40,
      }).translate(0, 0, z);
    const duct = new LatheGeometry(
      [
        [BORE / 2 + 1.6, -DEPTH / 2 + 1],
        [BORE / 2 + 1.6, DEPTH / 2 - 1],
        [BORE / 2 + 0.5, DEPTH / 2 - 0.3],
        [BORE / 2, DEPTH / 2 - 2],
        [BORE / 2, -DEPTH / 2 + 2],
        [BORE / 2 + 0.5, -DEPTH / 2 + 0.3],
        [BORE / 2 + 1.6, -DEPTH / 2 + 1],
      ].map(([r, y]) => new Vector2(r, y)),
      96,
    ).rotateX(Math.PI / 2);
    // Four slanted struts hold the motor at the back.
    const struts = [0, 1, 2, 3].map((i) => {
      const s = new Shape();
      s.moveTo(HUB - 3, -1.6);
      s.lineTo(BORE / 2 + 1, -1.1);
      s.lineTo(BORE / 2 + 1, 1.1);
      s.lineTo(HUB - 3, 1.6);
      return new ExtrudeGeometry(s, { depth: 3.4, bevelEnabled: false })
        .rotateZ((i * Math.PI) / 2 + 0.5)
        .translate(0, 0, -DEPTH / 2 + 0.3);
    });
    const motor = new LatheGeometry(
      [
        [0, -DEPTH / 2 + 0.2],
        [HUB - 1.5, -DEPTH / 2 + 0.2],
        [HUB - 0.8, -DEPTH / 2 + 0.9],
        [HUB - 0.8, -DEPTH / 2 + 5],
        [0, -DEPTH / 2 + 5],
      ].map(([r, y]) => new Vector2(r, y)),
      64,
    ).rotateX(Math.PI / 2);
    return mergeAll([flange(-DEPTH / 2 + 0.35), flange(DEPTH / 2 - 3.15), duct, ...struts, motor]);
  }, []);

  const hub = useDisposable(
    () =>
      new LatheGeometry(
        [
          [0, 10.2],
          [HUB - 2.6, 10.2],
          [HUB - 0.9, 9.6],
          [HUB, 8],
          [HUB, -6.5],
          [HUB - 1, -6.5],
        ].map(([r, y]) => new Vector2(r, y)),
        72,
      ).rotateX(Math.PI / 2),
    [],
  );
  const blades = useDisposable(
    () => mergeAll(Array.from({ length: BLADES }, (_, i) => blade((i / BLADES) * Math.PI * 2))),
    [],
  );
  const label = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#e8e6df';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2b6a8f';
      ctx.lineWidth = w * 0.03;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#1e2c36';
      fitText(ctx, 'VENTOINHA', w / 2, h * 0.34, w * 0.66, h * 0.11, {
        weight: 700,
        family: FONT_SANS,
      });
      fitText(ctx, '12 V ⎓ 0,15 A', w / 2, h * 0.5, w * 0.72, h * 0.1, {
        weight: 600,
        family: FONT_MONO,
      });
      fitText(ctx, 'PWM 25 kHz', w / 2, h * 0.64, w * 0.6, h * 0.085, {
        weight: 500,
        family: FONT_MONO,
      });
    },
    'fan-label',
    { width: 512, height: 512, fonts: [`700 40px ${FONT_SANS}`, `600 40px ${FONT_MONO}`] },
  );

  useFrame((_, dt) => {
    if (!rotor.current) return;
    // The rotor takes a moment to follow, like the real one.
    speed.current += (rpm - speed.current) * (1 - Math.exp(-2.5 * Math.min(dt, 0.1)));
    const visible = Math.min((speed.current / 60) * Math.PI * 2, 11 + speed.current / 400);
    rotor.current.rotation.z -= visible * Math.min(dt, 0.1);
  });
  const blur = Math.min(0.42, Math.max(0, (rpm - 300) / 4200));

  return (
    <group position={[0, SIZE / 2 + 3, 0]}>
      <mesh geometry={frame}>
        <Material preset="absBlack" color="#202124" roughness={0.48} />
      </mesh>
      <group ref={rotor}>
        <mesh geometry={hub}>
          <Material preset="absBlack" color="#26282c" roughness={0.42} />
        </mesh>
        <mesh geometry={blades}>
          <Material preset="absBlack" color="#33363b" roughness={0.36} side={DoubleSide} />
        </mesh>
        <mesh position={[0, 0, 10.25]}>
          <circleGeometry args={[HUB - 3.4, 64]} />
          <Material color="#ffffff" map={label} roughness={0.35} metalness={0.15} />
        </mesh>
      </group>
      {blur > 0.02 && (
        <mesh position={[0, 0, 6]} userData={{ noShadow: true }}>
          <ringGeometry args={[HUB, BORE / 2 - 1.2, 96]} />
          <meshStandardMaterial
            color="#4b4f56"
            roughness={0.4}
            transparent
            opacity={blur}
            depthWrite={false}
          />
        </mesh>
      )}
      {/* Rubber feet and the cable leaving the motor. */}
      {[-1, 1].map((s) => (
        <RoundedBox
          key={s}
          size={[12, 3.4, 34]}
          radius={1.2}
          position={[s * 30, -SIZE / 2 - 1.4, 0]}
        >
          <Material preset="rubber" color="#26272a" />
        </RoundedBox>
      ))}
      <Wire
        points={[
          [-12, -8, -DEPTH / 2 + 1],
          [-26, -22, -DEPTH / 2 - 1],
          [-34, -33, -DEPTH / 2 - 4],
        ]}
        radius={1.5}
        smooth
        material={{ preset: 'pvc', color: '#1b1b1d' }}
      />
    </group>
  );
}

/** One blade: a twisted, swept surface from the hub to the tip, 1,3 mm thick. */
function blade(start: number): BufferGeometry {
  const nr = 12;
  const nc = 12;
  const position: number[] = [];
  const index: number[] = [];
  const tip = BORE / 2 - 1.1;
  for (const face of [0, 1])
    for (let i = 0; i <= nr; i++) {
      const u = i / nr;
      const r = HUB - 0.3 + (tip - HUB + 0.3) * u;
      const chord = 0.8 - 0.12 * u;
      const sweep = 0.34 * u * u;
      const pitch = 14 - 5.5 * u;
      for (let j = 0; j <= nc; j++) {
        const v = j / nc;
        const a = start + sweep + (v - 0.5) * chord;
        const camber = Math.sin(v * Math.PI) * 1.5;
        const thick = Math.sin(Math.PI * Math.min(0.96, v + 0.04)) * 0.65 + 0.12;
        const z = (0.5 - v) * pitch + camber + (face ? thick : -thick);
        position.push(Math.cos(a) * r, Math.sin(a) * r, z);
      }
    }
  const row = nc + 1;
  const layer = (nr + 1) * row;
  for (let i = 0; i < nr; i++)
    for (let j = 0; j < nc; j++) {
      const a = i * row + j;
      const b = a + row;
      index.push(a, a + 1, b, b, a + 1, b + 1);
      index.push(a + layer, b + layer, a + 1 + layer, b + layer, b + 1 + layer, a + 1 + layer);
    }
  // Tip edge.
  for (let j = 0; j < nc; j++) {
    const a = nr * row + j;
    index.push(a, a + 1, a + layer, a + layer, a + 1, a + 1 + layer);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array((position.length / 3) * 2), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
