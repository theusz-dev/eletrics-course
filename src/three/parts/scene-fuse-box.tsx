/**
 * Lesson 17.5: the fuse box of a car, open, with one slot per circuit. Each
 * chosen blade fuse drops into its slot; one that is too small melts, and one
 * that is larger than the wire can take lets the wire smoke.
 */
import { formatNumber } from '../core/format';
import { Smoke } from '../fx/Smoke';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { Wire } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';
import { Shadowed, Slab, Sun } from './_scene-kit';
import FuseBlade from './fuse-blade';

export interface FuseBoxProps {
  /** Rating in each slot (A), joined by `,`; 0 = empty. */
  amps?: string;
  /** `pequeno`, `certo`, `folgado` or `perigoso` for each slot, joined by `,`. */
  states?: string;
}

const SLOTS = ['FARÓIS', 'LANTERNAS', 'BUZINA', 'VENTOINHA', 'TOMADA'];
const WIRES = ['#e2b21c', '#2f62b5', '#2e8b57', '#c4231c', '#8a5a34'];
const PITCH = 36;
const W = SLOTS.length * PITCH + 26;
const TOP = 34;
const slotX = (i: number) => (i - (SLOTS.length - 1) / 2) * PITCH;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const amps = String(p.amps).split(',');
  const states = String(p.states).split(',');
  return SLOTS.map((_, i) => ({ amps: Number(amps[i]) || 0, state: states[i] ?? '' }));
};

export const meta: PartMeta = {
  id: 'scene-fuse-box',
  label: 'Caixa de fusíveis do carro',
  category: 'cenas',
  summary:
    'Caixa de fusíveis aberta, com um lugar para cada circuito do carro: o fusível pequeno demais rompe e o grande demais deixa o fio esquentar.',
  defaults: { amps: '15,5,10,20,15', states: 'certo,certo,certo,certo,certo' },
  annotations: SLOTS.map((name, i) => ({
    at: [slotX(i), TOP + 26, 0] as [number, number, number],
    text: `Circuito: ${name.toLowerCase()}`,
  })),
  describe: (props) =>
    `Caixa de fusíveis de carro. ${resolve(props)
      .map(
        (s, i) =>
          `${SLOTS[i]!.toLowerCase()}: ${s.amps ? `${formatNumber(s.amps)} A${s.state === 'pequeno' ? ', rompido' : s.state === 'perigoso' ? ', com o fio esquentando' : ''}` : 'vazio'}`,
      )
      .join('; ')}.`,
  view: [0.16, 0.95, 1],
  stage: { environment: 'estudio', surface: false, margin: 0.86 },
};

function drawFace(c: CanvasRenderingContext2D, w: number, h: number) {
  c.fillStyle = '#eceae4';
  SLOTS.forEach((name, i) => {
    fitText(c, name, (slotX(i) / W + 0.5) * w, h * 0.86, w * 0.165, h * 0.09, {
      weight: 800,
      family: FONT_SANS,
    });
  });
}

export default function FuseBox(props: FuseBoxProps) {
  const slots = resolve(props as PartProps);
  const face = useCanvasTexture(drawFace, 'caixa-fusiveis-v1', {
    width: 1400,
    height: 560,
    fonts: [`800 40px ${FONT_SANS}`],
  });
  return (
    <Shadowed>
      <Slab
        size={[W + 120, 12, 210]}
        position={[0, -6, 14]}
        radius={3}
        color="#565c62"
        roughness={0.8}
      />
      <Slab
        size={[W, TOP, 82]}
        position={[0, TOP / 2, 0]}
        radius={5}
        color="#1c1d20"
        roughness={0.55}
      />
      <Slab
        size={[W + 12, 8, 94]}
        position={[0, 6, 0]}
        radius={3}
        color="#141517"
        roughness={0.6}
      />
      <mesh position={[0, TOP + 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, 82]} />
        <meshStandardMaterial map={face} transparent roughness={0.7} />
      </mesh>
      {slots.map((s, i) => {
        const hot = s.state === 'perigoso';
        const x = slotX(i);
        return (
          <group key={SLOTS[i]}>
            <Slab
              size={[25, 6, 12]}
              position={[x, TOP + 1, -4]}
              radius={2}
              color="#2b2d31"
              roughness={0.5}
            />
            {[-1, 1].map((k) => (
              <mesh key={k} position={[x + k * 7, TOP + 4.1, -4]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[6.4, 1.6]} />
                <meshBasicMaterial color="#050506" />
              </mesh>
            ))}
            {s.amps > 0 && (
              <group position={[x, TOP - 3, -4]}>
                <FuseBlade amps={s.amps} blown={s.state === 'pequeno'} />
              </group>
            )}
            <Wire
              points={[
                [x, 14, 40],
                [x, 12, 58],
                [x * 1.08, 3, 78],
                [x * 1.25, 2.4, 116],
              ]}
              radius={2.2}
              smooth
              material={{
                preset: 'pvc',
                color: hot ? '#3a1d14' : WIRES[i]!,
                roughness: hot ? 0.95 : 0.45,
              }}
            />
            {hot && <Smoke position={[x * 1.12, 6, 86]} radius={5} height={70} intensity={0.7} />}
          </group>
        );
      })}
      <mesh position={[-W / 2 - 24, 10, 0]}>
        <cylinderGeometry args={[7, 7, 20, 6]} />
        <Material preset="brass" roughness={0.35} />
      </mesh>
      <Wire
        points={[
          [-W / 2 - 24, 16, 0],
          [-W / 2 - 10, 20, 0],
          [-W / 2 + 3, 18, 0],
        ]}
        radius={4}
        smooth
        material={{ preset: 'pvc', color: '#c4231c' }}
      />
      <Sun from={[-260, 520, 300]} radius={210} intensity={2} />
    </Shadowed>
  );
}
