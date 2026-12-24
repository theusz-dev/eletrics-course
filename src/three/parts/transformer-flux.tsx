/**
 * How a transformer works (lesson 5.4): two windings on one laminated core,
 * with the flux drawn inside the iron. The arrows grow, shrink and turn round
 * with the alternating flux, 150 times slower than at 60 Hz; with a battery
 * they stand still and nothing reaches the secondary. Same numbers as the
 * lesson: 1.700 turns on 220 V in the primary, a 12 V and 5 W lamp as the load.
 */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Group } from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import { useView } from '../core/view';
import { Material } from '../materials/Material';
import { FONT_SANS, useCanvasTexture } from '../materials/textures';
import { tube } from '../shapes/geometry';
import { useDisposable, Wire } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { HelixCurve, useLaminationTexture } from './_power-shared';
import { Readout } from './_readout';
import LampIncandescent from './lamp-incandescent';

export interface TransformerFluxProps {
  /** What feeds the primary. */
  supply?: 'ca' | 'cc';
  /** Turns of the secondary; the primary always has 1.700. */
  secondary?: number;
}

const PRIMARY = 1700;
const MAINS = 220;
const LAMP_VOLTS = 12;
/** Above this the lamp burns out, as in the simulator. */
const LAMP_LIMIT = LAMP_VOLTS * 1.7;
/** Each wire drawn stands for this many turns of the secondary. */
const PER_WIRE = 10;

const HALF_W = 35;
const HALF_H = 29;
const LIMB = 14;
const DEPTH = 16;
const CORE_Y = 50;
const COIL_H = 40;
const OMEGA = 2 * Math.PI * 0.4;

function read(p: PartProps) {
  const turns = Math.round(Math.min(200, Math.max(40, Number(p.secondary) || 100)));
  const ac = p.supply !== 'cc';
  const volts = ac ? (MAINS * turns) / PRIMARY : 0;
  return { turns, ac, volts, burned: volts > LAMP_LIMIT };
}

export const meta: PartMeta = {
  id: 'transformer-flux',
  label: 'Transformador por dentro',
  category: 'magnetismo',
  summary:
    'Dois enrolamentos no mesmo núcleo de ferro, com o fluxo magnético à vista e uma lâmpada ligada no secundário.',
  defaults: { supply: 'ca', secondary: 100 },
  controls: {
    secondary: {
      kind: 'number',
      label: 'Espiras do secundário',
      min: 40,
      max: 200,
      step: 10,
    },
    supply: {
      kind: 'select',
      label: 'Alimentação do primário',
      options: [
        { value: 'ca', label: 'Rede, 220 V em CA' },
        { value: 'cc', label: 'Bateria, em CC' },
      ],
    },
  },
  annotations: [
    { at: [-HALF_W, CORE_Y + 21, 16], text: 'Primário: 1.700 espiras de fio fino' },
    { at: [HALF_W, CORE_Y + 21, 15], text: 'Secundário: cada volta desenhada vale 10 espiras' },
    { at: [0, CORE_Y + HALF_H + 7, 8], text: 'Núcleo de chapas de ferro: guia o fluxo (laranja)' },
    { at: [88, 48, 0], text: 'Lâmpada de 12 V no secundário' },
  ],
  describe: (p) => {
    const { turns, ac, volts, burned } = read(p);
    if (!ac)
      return 'Com uma bateria no primário, o fluxo existe, mas fica parado. Sem fluxo mudando, o secundário não recebe tensão e a lâmpada fica apagada.';
    const set = `Primário de 1.700 espiras em 220 V e secundário de ${formatNumber(turns)}: saem ${formatNumber(volts)} V.`;
    if (burned) return `${set} É demais para a lâmpada de 12 V, e ela queima.`;
    if (volts < 9) return `${set} A lâmpada de 12 V acende fraca.`;
    if (volts > 15) return `${set} A lâmpada de 12 V brilha forte demais e dura pouco.`;
    return `${set} A lâmpada de 12 V acende normal.`;
  },
  view: [0.1, 0.45, 1.5],
  stage: { margin: 1.02 },
  animated: true,
};

/** Arrows along the middle of the iron, clockwise: position and direction. */
const ARROWS: { at: Vec3; turn: number }[] = [
  ...[-21, 0, 21].flatMap((x) => [
    { at: [x, HALF_H, 0] as Vec3, turn: 0 },
    { at: [x, -HALF_H, 0] as Vec3, turn: Math.PI },
  ]),
  ...[-13, 13].flatMap((y) => [
    { at: [HALF_W, y, 0] as Vec3, turn: -Math.PI / 2 },
    { at: [-HALF_W, y, 0] as Vec3, turn: Math.PI / 2 },
  ]),
];

export default function TransformerFlux(props: TransformerFluxProps) {
  const { turns, ac, volts, burned } = read({ ...meta.defaults, ...props } as PartProps);
  const reduced = useReducedMotion();
  const { instant } = useView();
  const still = reduced || !!instant;
  const flux = useRef<Group>(null);
  const time = useRef(0);

  useFrame((_, delta) => {
    if (!flux.current) return;
    if (ac && !still) time.current += Math.min(delta, 0.05) * OMEGA;
    const level = ac && !still ? Math.sin(time.current) : 1;
    // Never exactly zero: a matrix without size cannot be inverted.
    const size = Math.sign(level || 1) * Math.max(0.02, Math.abs(level));
    const thick = 0.45 + 0.55 * Math.abs(level);
    for (const arrow of flux.current.children) arrow.scale.set(size, thick, thick);
  });

  const lamination = useLaminationTexture('color');
  const thin = useDisposable(() => {
    const n = 50;
    return tube(new HelixCurve(15, COIL_H / n, n), 0.4, { radial: 6, segments: n * 22 });
  }, []);
  const wires = Math.round(turns / PER_WIRE);
  const thick = useDisposable(
    () => tube(new HelixCurve(13.2, 2, wires), 0.95, { radial: 8, segments: wires * 30 }),
    [wires],
  );

  const top = CORE_Y + wires;
  const bottom = CORE_Y - wires;
  const leads = useMemo((): Vec3[][] => {
    const x = HALF_W + 13.2;
    return [
      [
        [x, top, 0],
        [x + 10, top, 0],
        [72, 22, 6],
        [80, 9, 6],
      ],
      [
        [x, bottom, 0],
        [x + 7, bottom, 0],
        [70, 12, -6],
        [80, 9, -6],
      ],
    ];
  }, [top, bottom]);

  const box = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#eceef0';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1b1d21';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${h * 0.17}px ${FONT_SANS}`;
      ctx.fillText(ac ? 'Rede' : 'Bateria', w / 2, h * 0.24);
      ctx.font = `700 ${h * 0.32}px ${FONT_SANS}`;
      ctx.fillText(ac ? '220 V ~' : 'CC', w / 2, h * 0.6);
    },
    `trafo-fonte|${ac}`,
    { width: 384, height: 288 },
  );

  return (
    <group>
      <mesh position={[0, 2, 0]}>
        <boxGeometry args={[220, 4, 58]} />
        <Material preset="absWhite" color="#7d838a" />
      </mesh>
      {[-22, 22].map((x) => (
        <mesh key={x} position={[x, 9, 0]}>
          <boxGeometry args={[12, 11, 22]} />
          <Material preset="absBlack" color="#2b2d31" />
        </mesh>
      ))}

      <group position={[0, CORE_Y, 0]}>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[0, s * HALF_H, 0]}>
              <boxGeometry args={[HALF_W * 2 + LIMB, LIMB, DEPTH]} />
              <Material color="#f2f4f7" metalness={0.35} roughness={0.5} map={lamination} />
            </mesh>
            <mesh position={[s * HALF_W, 0, 0]}>
              <boxGeometry args={[LIMB, HALF_H * 2 - LIMB, DEPTH]} />
              <Material color="#f2f4f7" metalness={0.35} roughness={0.5} map={lamination} />
            </mesh>
            {[-1, 1].map((v) => (
              <mesh key={v} position={[s * HALF_W, v * (COIL_H / 2 + 0.9), 0]}>
                <cylinderGeometry args={[17, 17, 1.6, 48]} />
                <Material preset="absBlack" color="#22242a" />
              </mesh>
            ))}
            <mesh position={[s * HALF_W, 0, 0]}>
              <cylinderGeometry args={[12, 12, COIL_H, 48, 1, true]} />
              <Material preset="absWhite" color="#d8cfb8" />
            </mesh>
          </group>
        ))}
        <mesh position={[-HALF_W, 0, 0]}>
          <cylinderGeometry args={[14.7, 14.7, COIL_H, 48, 1, true]} />
          <Material preset="magnetWire" />
        </mesh>
        <mesh geometry={thin} position={[-HALF_W, -COIL_H / 2, 0]}>
          <Material preset="magnetWire" />
        </mesh>
        <mesh geometry={thick} position={[HALF_W, -wires, 0]}>
          <Material preset="magnetWire" color="#c9713a" />
        </mesh>

        {/* Drawn over the iron and the windings: the flux is inside them. */}
        <group ref={flux}>
          {ARROWS.map(({ at, turn }, i) => (
            <group key={i} position={at} rotation={[0, 0, turn]}>
              <mesh position={[-2, 0, 0]} rotation={[0, 0, Math.PI / 2]} renderOrder={20}>
                <cylinderGeometry args={[1.3, 1.3, 10, 14]} />
                <FluxMaterial />
              </mesh>
              <mesh position={[6, 0, 0]} rotation={[0, 0, -Math.PI / 2]} renderOrder={20}>
                <coneGeometry args={[3.2, 6.5, 20]} />
                <FluxMaterial />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* The supply and its two wires to the primary. */}
      <group position={[-88, 4, 0]}>
        <mesh position={[0, 15, 0]}>
          <boxGeometry args={[34, 30, 28]} />
          <Material preset="absBlack" color="#2b2d31" />
        </mesh>
        <mesh position={[0, 15, 14.1]}>
          <planeGeometry args={[30, 22.5]} />
          <Material color="#ffffff" map={box} roughness={0.6} />
        </mesh>
      </group>
      <Wire
        points={[
          [-71, 26, 4],
          [-60, 26, 4],
          [-56, CORE_Y + 19, 2],
          [-HALF_W - 14, CORE_Y + 19, 2],
        ]}
        radius={1}
        bend={6}
        material={{ preset: 'pvc', color: '#c4211b' }}
      />
      <Wire
        points={[
          [-71, 14, -4],
          [-58, 14, -4],
          [-54, CORE_Y - 19, 0],
          [-HALF_W - 14, CORE_Y - 19, 0],
        ]}
        radius={1}
        bend={6}
        material={{ preset: 'pvc', color: '#1f5fb8' }}
      />

      {leads.map((points, i) => (
        <Wire
          key={i}
          points={points}
          radius={1.1}
          bend={5}
          material={{ preset: 'pvc', color: i === 0 ? '#e08a1e' : '#1d1d20' }}
        />
      ))}
      <group position={[88, 4, 0]}>
        <mesh position={[0, 5, 0]}>
          <cylinderGeometry args={[11, 12, 10, 40]} />
          <Material preset="absBlack" color="#2b2d31" />
        </mesh>
        <group position={[0, 5, 0]}>
          <LampIncandescent
            variant="automotiva"
            watts={5}
            brightness={burned ? 0 : (volts / LAMP_VOLTS) ** 1.6}
            burned={burned}
          />
        </group>
      </group>
      <Readout
        title="Tensão no secundário"
        value={`${volts.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} V~`}
        position={[46, 0, 46]}
      />
    </group>
  );
}

function FluxMaterial() {
  return (
    <meshBasicMaterial
      color="#ff8a1c"
      transparent
      opacity={0.9}
      depthTest={false}
      toneMapped={false}
    />
  );
}
