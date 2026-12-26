/**
 * V dipole for weather satellites at 137 MHz, the simple antenna of home
 * ground stations: two aluminium rods of 53 cm (about a quarter wave,
 * a little shorter than 54,7 cm because of the rod's thickness) in a
 * horizontal plane, opened at 120°, on a PVC junction box at the top of a
 * mast. The coax's core goes to one rod and the braid to the other. The V
 * points north–south, along the usual track of polar satellites. Typical
 * dimensions.
 */
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { Wire } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';

export interface VDipoleProps {
  /** Angle between the two rods (degrees). */
  angle?: number;
}

const ARM = 530;
const MAST = { r: 16, h: 600 };

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return { angle: Math.min(Math.max(Number(p.angle), 60), 180) };
};

export const meta: PartMeta = {
  id: 'v-dipole',
  label: 'Dipolo em V para 137 MHz',
  category: 'conexoes',
  summary:
    'Antena simples para receber satélites meteorológicos: duas varetas de 53 cm na horizontal, abertas a 120°, num mastro de PVC.',
  defaults: { angle: 120 },
  controls: {
    angle: { kind: 'number', label: 'Abertura', min: 60, max: 180, step: 5, unit: '°' },
  },
  annotations: [
    { at: [0, 0, 0], anchor: 'vd-arm', text: 'Vareta de 53 cm: cerca de ¼ de onda em 137 MHz' },
    { at: [0, 0, 0], anchor: 'vd-box', text: 'Caixa: vivo numa vareta, malha na outra' },
    { at: [0, 0, 0], anchor: 'vd-cable', text: 'Cabo coaxial até o receptor' },
    { at: [0, 0, 0], anchor: 'vd-north', text: 'O V aponta para o norte ou para o sul' },
  ],
  explode: true,
  describe: (props) => {
    const p = resolve(props);
    return `Dipolo em V: duas varetas de alumínio de 53 cm na horizontal, abertas a ${p.angle}°, presas numa caixinha de PVC no alto de um mastro. O cabo coaxial sai da caixa e desce pelo mastro.`;
  },
  view: [0.8, 0.7, 1],
  ground: 'nenhum',
};

export default function VDipole(props: VDipoleProps) {
  const p = resolve(props as PartProps);
  const half = ((p.angle / 2) * Math.PI) / 180;
  const top = MAST.h + 30;
  return (
    <group>
      <mesh position={[0, MAST.h / 2, 0]}>
        <cylinderGeometry args={[MAST.r, MAST.r, MAST.h, 24]} />
        <Material preset="absGray" />
      </mesh>
      <Explode offset={[0, 80, 0]}>
        <mesh position={[0, top, 0]}>
          <boxGeometry args={[70, 50, 70]} />
          <Material preset="absWhite" />
        </mesh>
        <Anchor name="vd-box" position={[35, top + 10, 35]} />
        {[-1, 1].map((s) => (
          <group key={s} position={[0, top, 0]} rotation={[0, s * half, 0]}>
            {/* Rod along local +Z, from the box outwards. */}
            <mesh position={[0, 0, 35 + ARM / 2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[5, 5, ARM, 16]} />
              <Material preset="brushedAluminum" color="#9aa0a6" />
            </mesh>
            {s === 1 && <Anchor name="vd-arm" position={[0, 6, 35 + ARM * 0.6]} />}
          </group>
        ))}
        <Anchor name="vd-north" position={[0, top + 10, 220]} />
      </Explode>
      <Wire
        points={[
          [0, top - 25, -36],
          [0, top - 60, -MAST.r - 4],
          [0, 40, -MAST.r - 4],
        ]}
        radius={3}
        smooth
        material={{ preset: 'absBlack' }}
      />
      <Anchor name="vd-cable" position={[0, MAST.h * 0.5, -MAST.r - 4]} />
    </group>
  );
}
