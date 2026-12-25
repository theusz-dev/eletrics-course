/**
 * Yagi antenna for UHF digital TV (470 to 698 MHz), in the usual layout of
 * the roof antennas sold in Brazil: a square aluminium boom, a reflector of
 * three rods at the back, the folded dipole that feeds the cable through a
 * small balun box, and a row of directors that get a little shorter towards
 * the front. Lengths follow the band: a half wave at 580 MHz is about 26 cm,
 * the dipole is a little shorter than that and the directors shorter still.
 * Typical dimensions; no maker's model. Horizontal elements: Brazilian TV is
 * horizontally polarised.
 */
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { Wire } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';

export interface YagiAntennaProps {
  /** Number of directors (the antenna has this plus 2 elements, counting the reflector as one). */
  directors?: number;
}

const BOOM = { w: 15, y: 420 };
const ROD = 4;
const REFLECTOR = { x: 0, length: 300, spread: 60 };
const DIPOLE = { x: 110, length: 236, gap: 24 };
const FIRST = 170;
const STEP = 75;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return { directors: Math.round(Math.min(Math.max(Number(p.directors), 2), 16)) };
};

/** Gain over a half-wave dipole (dBd), a typical figure for this length. */
export const yagiGain = (directors: number) => 2 + 2 * Math.log2(1 + directors);

export const meta: PartMeta = {
  id: 'yagi-antenna',
  label: 'Antena yagi de TV (UHF)',
  category: 'conexoes',
  summary:
    'Antena externa de TV digital: refletor atrás, dipolo dobrado no meio, com a caixinha do balun, e diretores na frente, todos na horizontal.',
  defaults: { directors: 8 },
  controls: {
    directors: { kind: 'number', label: 'Diretores', min: 2, max: 16, step: 1 },
  },
  annotations: [
    {
      at: [0, 0, 0],
      anchor: 'yg-reflector',
      text: 'Refletor: devolve o sinal que passou do dipolo',
    },
    { at: [0, 0, 0], anchor: 'yg-dipole', text: 'Dipolo dobrado: o único elemento ligado ao cabo' },
    { at: [0, 0, 0], anchor: 'yg-balun', text: 'Balun: passa de 300 Ω para os 75 Ω do cabo' },
    { at: [0, 0, 0], anchor: 'yg-directors', text: 'Diretores: estreitam o feixe e dão ganho' },
    { at: [0, 0, 0], anchor: 'yg-front', text: 'Esta ponta aponta para as torres' },
  ],
  explode: true,
  describe: (props) => {
    const p = resolve(props);
    return `Antena yagi de UHF com ${p.directors + 2} elementos horizontais num tubo de alumínio: refletor de três varetas atrás, dipolo dobrado com a caixa do balun e ${p.directors} diretores na frente. Ganho típico de ${formatNumber(Math.round(yagiGain(p.directors)), 3)} dB sobre um dipolo. A ponta com os diretores aponta para as torres de TV.`;
  },
  view: [-0.45, 0.6, 1],
  ground: 'nenhum',
};

export default function YagiAntenna(props: YagiAntennaProps) {
  const p = resolve(props as PartProps);
  const directors = Array.from({ length: p.directors }, (_, k) => ({
    x: FIRST + k * STEP,
    length: 220 - 2.5 * k,
  }));
  const boomLength = FIRST + (p.directors - 1) * STEP + 40;
  const half = DIPOLE.length / 2;

  return (
    <group>
      {/* Mast and clamp. */}
      <mesh position={[DIPOLE.x + 40, BOOM.y / 2 - 10, 0]}>
        <cylinderGeometry args={[12.7, 12.7, BOOM.y - 20, 32]} />
        <Material preset="zinc" />
      </mesh>
      <mesh position={[DIPOLE.x + 40, BOOM.y - 12, 0]}>
        <boxGeometry args={[40, 20, 34]} />
        <Material preset="aluminum" />
      </mesh>
      {/* Boom. */}
      <mesh position={[boomLength / 2 - 20, BOOM.y, 0]}>
        <boxGeometry args={[boomLength, BOOM.w, BOOM.w]} />
        <Material preset="brushedAluminum" />
      </mesh>
      {/* Reflector: three rods on a vertical bracket. */}
      <Explode offset={[-80, 0, 0]}>
        <mesh position={[REFLECTOR.x, BOOM.y, 0]}>
          <boxGeometry args={[10, REFLECTOR.spread * 2 + 10, 8]} />
          <Material preset="aluminum" />
        </mesh>
        {[-1, 0, 1].map((k) => (
          <mesh
            key={k}
            position={[REFLECTOR.x, BOOM.y + k * REFLECTOR.spread, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[ROD, ROD, REFLECTOR.length, 16]} />
            <Material preset="aluminum" />
          </mesh>
        ))}
        <Anchor
          name="yg-reflector"
          position={[REFLECTOR.x, BOOM.y + REFLECTOR.spread, REFLECTOR.length / 2]}
        />
      </Explode>
      {/* Folded dipole above the boom, with the balun box. */}
      <Explode offset={[0, 90, 0]}>
        <Wire
          points={[
            [DIPOLE.x, BOOM.y + 30, -6],
            [DIPOLE.x, BOOM.y + 30, -half],
            [DIPOLE.x, BOOM.y + 30 + DIPOLE.gap, -half],
            [DIPOLE.x, BOOM.y + 30 + DIPOLE.gap, half],
            [DIPOLE.x, BOOM.y + 30, half],
            [DIPOLE.x, BOOM.y + 30, 6],
          ]}
          radius={ROD}
          bend={10}
          material={{ preset: 'aluminum' }}
        />
        <Anchor name="yg-dipole" position={[DIPOLE.x, BOOM.y + 30 + DIPOLE.gap, -half + 20]} />
        <mesh position={[DIPOLE.x, BOOM.y + 18, 0]}>
          <boxGeometry args={[34, 26, 30]} />
          <Material preset="absBlack" />
        </mesh>
        <Anchor name="yg-balun" position={[DIPOLE.x, BOOM.y + 31, 0]} />
        {/* Coax leaving the balun along the boom to the mast. */}
        <Wire
          points={[
            [DIPOLE.x + 17, BOOM.y + 12, 0],
            [DIPOLE.x + 30, BOOM.y + 4, 12],
            [DIPOLE.x + 30, BOOM.y - 40, 14],
            [DIPOLE.x + 30, 0, 14],
          ]}
          radius={3.4}
          smooth
          material={{ preset: 'absBlack' }}
        />
      </Explode>
      {/* Directors. */}
      <Explode offset={[90, 0, 0]}>
        {directors.map((d, k) => (
          <mesh
            key={k}
            position={[d.x, BOOM.y + BOOM.w / 2 + ROD, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[ROD, ROD, d.length, 16]} />
            <Material preset="aluminum" />
          </mesh>
        ))}
        <Anchor
          name="yg-directors"
          position={[FIRST + STEP, BOOM.y + 15, directors[1]!.length / 2]}
        />
        <Anchor name="yg-front" position={[boomLength - 20, BOOM.y + 10, 0]} />
      </Explode>
    </group>
  );
}
