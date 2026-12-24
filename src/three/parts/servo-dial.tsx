/**
 * The hobby servo of lesson 8.5 with a printed protractor under the horn, so
 * the angle asked by the pulse can be read: 0° on the right, 90° away from
 * the reader and 180° on the left.
 */
import { DoubleSide, RingGeometry } from 'three';
import { formatNumber } from '../core/format';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';
import ServoMotor from './servo-motor';

export interface ServoDialProps {
  /** Angle of the horn (0 to 180°). */
  angle?: number;
}

/** Card with the scale, resting on the servo's lid around the shaft boss. */
const R_IN = 7;
const R_OUT = 38;
const CARD_Y = 23.2;

const angleOf = (props: PartProps) =>
  Math.max(0, Math.min(180, Number({ ...meta.defaults, ...props }.angle) || 0));

export const meta: PartMeta = {
  id: 'servo-dial',
  label: 'Micro servo com transferidor',
  category: 'eletromecanicos',
  summary: 'Micro servo de 9 g com uma escala de 0° a 180° debaixo do braço.',
  defaults: { angle: 90 },
  controls: {
    angle: { kind: 'number', label: 'Ângulo', min: 0, max: 180, step: 1, unit: '°' },
  },
  annotations: [
    { at: [0, 30, 0], text: 'Braço preso ao eixo de saída' },
    { at: [0, CARD_Y, -30], text: 'Escala: 90° é o meio do curso' },
  ],
  describe: (props) =>
    `Micro servo visto de cima, com o braço apontando para ${formatNumber(Math.round(angleOf(props)))}° numa escala de 0° (à direita) a 180° (à esquerda).`,
  view: [0.12, 1.25, 1],
  stage: { margin: 1.08 },
};

export default function ServoDial(props: ServoDialProps) {
  const angle = angleOf(props as PartProps);
  const card = useDisposable(() => {
    // A little past the half turn, so the end marks have room.
    const g = new RingGeometry(R_IN, R_OUT, 96, 1, -0.16, Math.PI + 0.32);
    const uv = g.getAttribute('uv');
    const pos = g.getAttribute('position');
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, pos.getX(i) / (2 * R_OUT) + 0.5, pos.getY(i) / (2 * R_OUT) + 0.5);
    return g;
  }, []);
  const scale = useCanvasTexture(
    (ctx, w) => {
      const c = w / 2;
      const s = c / R_OUT;
      ctx.fillStyle = '#1b2d4a';
      ctx.fillRect(0, 0, w, w);
      ctx.strokeStyle = '#ffffff';
      for (let a = 0; a <= 180; a += 5) {
        const major = a % 45 === 0;
        const r = (a * Math.PI) / 180;
        const inner = R_OUT - (major ? 6 : a % 15 === 0 ? 4 : 2.4);
        ctx.lineWidth = (major ? 0.9 : 0.4) * s;
        ctx.beginPath();
        ctx.moveTo(c + Math.cos(r) * inner * s, c - Math.sin(r) * inner * s);
        ctx.lineTo(c + Math.cos(r) * (R_OUT - 0.5) * s, c - Math.sin(r) * (R_OUT - 0.5) * s);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      for (const a of [0, 45, 90, 135, 180]) {
        const r = (a * Math.PI) / 180;
        const x = c + Math.cos(r) * 26 * s;
        const y = c - Math.sin(r) * 26 * s;
        fitText(ctx, `${a}°`, x, y, 12 * s, 7 * s, { weight: 700, family: FONT_SANS });
      }
    },
    'servo-dial',
    { width: 1024, height: 1024, fonts: [`700 40px ${FONT_SANS}`] },
  );

  return (
    <group>
      {/* The output shaft (5.3 mm off the centre of the case) goes to the origin. */}
      <group rotation={[0, Math.PI / 2, 0]} position={[0, 0, 5.3]}>
        <ServoMotor angle={angle} />
      </group>
      <mesh geometry={card} rotation={[-Math.PI / 2, 0, 0]} position={[0, CARD_Y, 0]} castShadow>
        <Material color="#ffffff" map={scale} roughness={0.7} side={DoubleSide} />
      </mesh>
    </group>
  );
}
