/**
 * Classroom generator with a commanded angle: one copper loop between the
 * curved poles of two magnets, with slip rings, carbon brushes and a
 * centre-zero needle meter on the output. Seen along the shaft: the field
 * goes from the N pole (left) to the S pole (right), and the loop angle is 0°
 * with side A on top. The voltage is the sine of that angle, so the needle
 * and the current markers change sign every half turn.
 *
 * Teaching model, no standard dimensions (loop 52 × 60 mm).
 */
import { useRef } from 'react';
import { Shape, type Group } from 'three';
import { formatNumber } from '../core/format';
import { Anchor } from '../core/view';
import { CurrentFlow } from '../fx/CurrentFlow';
import { Material } from '../materials/Material';
import { FONT_SANS, getNoiseTexture, useCanvasTexture } from '../materials/textures';
import { Wire, useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { extrudeAlongZ } from './_em-geometry';
import { useSmooth } from './_em-kit';
import { Arrow, RoundedBox, Tag, useWoodTexture } from './_lesson-scene-kit';

export interface LoopGeneratorProps {
  /** Loop angle (degrees); 0 = side A on top, no voltage. */
  angle?: number;
  /** Output voltage over the meter's full scale, −1 to 1. */
  output?: number;
}

/** Shaft height, loop half-width and half-length. */
const H = 62;
const R = 26;
const HALF = 30;
const POLE_IN = 34;
const WIRE = 1.5;
const RINGS = [43, 52] as const;
const RING_R = 8;
const METER: Vec3 = [56, 8, 68];

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    angle: Number(p.angle) || 0,
    output: Math.max(-1, Math.min(1, Number(p.output) || 0)),
  };
};

export const meta: PartMeta = {
  id: 'loop-generator',
  label: 'Gerador de uma espira',
  category: 'energia',
  summary:
    'Uma espira de cobre entre os polos de dois ímãs, com anéis coletores, escovas e um medidor de ponteiro com zero no centro.',
  defaults: { angle: 65, output: 0.9 },
  controls: {
    angle: { kind: 'number', label: 'Ângulo da espira', min: 0, max: 360, step: 1, unit: '°' },
    output: { kind: 'number', label: 'Tensão (fração do fundo)', min: -1, max: 1, step: 0.05 },
  },
  annotations: [
    { at: [-POLE_IN - 12, H + 34, 20], text: 'Polo norte do ímã' },
    { at: [POLE_IN + 12, H + 34, 20], text: 'Polo sul do ímã' },
    { at: [0, 0, 0], anchor: 'loop', text: 'Lado A da espira' },
    { at: [0, H + RING_R, RINGS[1]], text: 'Anéis coletores: giram com a espira' },
    { at: [-16, H, RINGS[0]], text: 'Escovas de carvão: ficam paradas' },
    { at: [METER[0], 52, METER[2] + 8], text: 'Medidor: o ponteiro vai para os dois lados' },
  ],
  describe: (props) => {
    const p = read(props);
    const side =
      Math.abs(p.output) < 0.02
        ? 'no zero'
        : p.output > 0
          ? 'para o lado positivo'
          : 'para o lado negativo';
    return `Gerador didático: uma espira de cobre a ${formatNumber(Math.round(p.angle))}°, entre o polo norte (vermelho) e o polo sul (azul) de dois ímãs. Dois anéis e duas escovas levam a tensão a um medidor de ponteiro, que está ${side}.`;
  },
  view: [0.3, 0.95, 1],
  stage: { margin: 1.08 },
  ground: 'bancada',
};

/** Magnet with a concave pole face, drawn on the right side (+X). */
function poleShape(): Shape {
  const s = new Shape();
  const half = 30;
  const a = Math.asin(half / (POLE_IN + 4));
  s.moveTo(POLE_IN + 36, -half);
  s.lineTo(POLE_IN + 36, half);
  s.lineTo(Math.cos(a) * (POLE_IN + 4), half);
  s.absarc(0, 0, POLE_IN + 4, a, -a, true);
  s.closePath();
  return s;
}

const LOOP: Vec3[] = [
  [0, 0, RINGS[1]],
  [0, 0, HALF + 6],
  [0, -R, HALF],
  [0, -R, -HALF],
  [0, R, -HALF],
  [0, R, HALF],
  [0, 5, HALF + 4],
  [0, 5, RINGS[0]],
];

const FIELD_Y = [-18, 0, 18];

export default function LoopGenerator(props: LoopGeneratorProps) {
  const p = read(props as PartProps);
  const noise = getNoiseTexture();
  const wood = useWoodTexture('#9a6a40');
  const needle = useRef<Group>(null);
  useSmooth(
    [p.output],
    ([v]) => {
      if (needle.current) needle.current.rotation.z = -v! * 0.85;
    },
    16,
  );
  const pole = useDisposable(
    () => extrudeAlongZ(poleShape(), HALF * 2 + 4, 1.4, { curveSegments: 40 }),
    [],
  );
  const dial = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#f7f5ec';
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h * 0.95;
      ctx.strokeStyle = '#1b1c1f';
      ctx.fillStyle = '#1b1c1f';
      ctx.textAlign = 'center';
      for (let k = -5; k <= 5; k++) {
        const a = (k / 5) * 0.85;
        const long = k % 5 === 0;
        ctx.lineWidth = long ? 6 : 3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.sin(a) * h * 0.74, cy - Math.cos(a) * h * 0.74);
        ctx.lineTo(
          cx + Math.sin(a) * h * (long ? 0.6 : 0.66),
          cy - Math.cos(a) * h * (long ? 0.6 : 0.66),
        );
        ctx.stroke();
      }
      ctx.font = `700 ${h * 0.15}px ${FONT_SANS}`;
      for (const [t, a] of [
        ['−', -0.85],
        ['0', 0],
        ['+', 0.85],
      ] as const)
        ctx.fillText(t, cx + Math.sin(a) * h * 0.86, cy - Math.cos(a) * h * 0.8);
      ctx.font = `600 ${h * 0.17}px ${FONT_SANS}`;
      ctx.fillText('V', cx, cy - h * 0.3);
    },
    'dial',
    { width: 512, height: 320 },
  );
  const rotation = -(p.angle * Math.PI) / 180;
  const brushLead = (i: 0 | 1): Vec3[] => {
    const x = i === 0 ? -17 : 17;
    return i === 0
      ? [
          [x, H, RINGS[0]],
          [x - 6, H, RINGS[0]],
          [x - 6, 10, RINGS[0]],
          [x - 6, 10, 84],
          [METER[0] - 9, 10, 84],
          [METER[0] - 9, 14, METER[2] + 9],
        ]
      : [
          [x, H, RINGS[1]],
          [x + 8, H, RINGS[1]],
          [x + 8, 12, RINGS[1]],
          [METER[0] + 9, 12, RINGS[1] + 26],
          [METER[0] + 9, 14, METER[2] + 9],
        ];
  };

  return (
    <group>
      <RoundedBox size={[180, 8, 150]} radius={2.4} position={[0, 4, 16]}>
        <Material color="#ffffff" map={wood} roughness={0.55} clearcoat={0.35} />
      </RoundedBox>

      {/* Magnets on brackets, with their letters. */}
      {([1, -1] as const).map((s) => (
        <group key={s}>
          <mesh
            geometry={pole}
            position={[0, H, 0]}
            rotation={[0, 0, s === 1 ? 0 : Math.PI]}
            castShadow
          >
            <Material
              color={s === 1 ? '#1f55c4' : '#c1261d'}
              roughness={0.38}
              clearcoat={0.5}
              clearcoatRoughness={0.3}
            />
          </mesh>
          <Tag
            text={s === 1 ? 'S' : 'N'}
            width={20}
            height={22}
            color="#ffffff"
            position={[s * (POLE_IN + 21), H, HALF + 2.2]}
          />
          <RoundedBox size={[34, H - 36, 52]} radius={2} position={[s * 54, (H - 20) / 2 - 2, 0]}>
            <Material preset="aluminum" roughnessMap={noise} />
          </RoundedBox>
        </group>
      ))}

      {/* The field across the gap: faint arrows from N to S. */}
      {FIELD_Y.map((y) => (
        <group key={y} position={[-POLE_IN + 3, H + y, -HALF * 0.4]}>
          <Arrow to={[(POLE_IN - 3) * 2, 0, 0]} radius={0.55} color="#7c8ea6" />
        </group>
      ))}

      {/* Bearings and shaft. */}
      {[-46, 66].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <RoundedBox size={[12, H - 10, 5]} radius={1.2} position={[0, (H - 10) / 2 + 8, 0]}>
            <Material preset="brushedAluminum" roughnessMap={noise} />
          </RoundedBox>
          <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[7, 7, 6, 40]} />
            <Material preset="brass" />
          </mesh>
        </group>
      ))}

      <group position={[0, H, 0]} rotation={[0, 0, rotation]}>
        <mesh position={[0, 0, 56]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[2.6, 2.6, 44, 24]} />
          <Material preset="steel" />
        </mesh>
        <mesh position={[0, 0, -46]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[2.6, 2.6, 30, 24]} />
          <Material preset="steel" />
        </mesh>
        {/* Insulating former that carries the loop. */}
        {[HALF - 3, -HALF + 3].map((z) => (
          <RoundedBox key={z} size={[4, 2 * R - 2, 4]} radius={1} position={[0, 0, z]}>
            <Material preset="nylonNatural" />
          </RoundedBox>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.8, 1.8, 2 * HALF + 8, 20]} />
          <Material preset="nylonNatural" />
        </mesh>
        <Wire points={LOOP} radius={WIRE} bend={5} radial={16} material={{ preset: 'copper' }} />
        <Tag text="A" width={9} height={9} position={[7, R, HALF + 2]} color="#b4470f" />
        <Anchor name="loop" position={[0, R, HALF * 0.5]} />
        <CurrentFlow
          points={LOOP}
          current={Math.abs(p.output) < 0.02 ? 0 : p.output}
          convention="convencional"
          spacing={9}
          radius={2.1}
          bend={5}
          speedPerAmp={34}
        />
        {/* Slip rings on an insulating sleeve. */}
        <mesh position={[0, 0, 49]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[6, 6, 20, 32]} />
          <Material preset="absBlack" />
        </mesh>
        {RINGS.map((z) => (
          <mesh key={z} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[RING_R, RING_R, 5, 48]} />
            <Material preset="copper" roughness={0.2} />
          </mesh>
        ))}
      </group>

      {/* Brushes in their holders, and the leads to the meter. */}
      {([0, 1] as const).map((i) => {
        const s = i === 0 ? -1 : 1;
        return (
          <group key={i}>
            <RoundedBox size={[7, 5, 4.4]} radius={0.6} position={[s * 11.5, H, RINGS[i]]}>
              <Material preset="carbonFilm" roughness={0.7} />
            </RoundedBox>
            <RoundedBox size={[7, 8, 7]} radius={1} position={[s * 17, H, RINGS[i]]}>
              <Material preset="brass" />
            </RoundedBox>
            <Wire
              points={brushLead(i)}
              radius={1.3}
              bend={5}
              material={{ preset: 'pvc', color: i === 0 ? '#1c1c1e' : '#c21f1b' }}
            />
          </group>
        );
      })}

      {/* Needle meter. */}
      <group position={METER} rotation={[-0.2, -0.1, 0]}>
        <RoundedBox size={[56, 42, 16]} radius={2.6} position={[0, 21, 0]}>
          <Material preset="absDark" roughnessMap={noise} />
        </RoundedBox>
        <mesh position={[0, 24, 8.1]}>
          <planeGeometry args={[48, 30]} />
          <Material color="#ffffff" map={dial} roughness={0.7} />
        </mesh>
        <group ref={needle} position={[0, 10.6, 8.7]}>
          <mesh position={[0, 11, 0]}>
            <boxGeometry args={[0.8, 22, 0.3]} />
            <Material color="#c1261d" roughness={0.4} />
          </mesh>
        </group>
        <mesh position={[0, 10.6, 9]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[2.4, 2.4, 1.4, 24]} />
          <Material preset="absBlack" />
        </mesh>
      </group>
    </group>
  );
}
