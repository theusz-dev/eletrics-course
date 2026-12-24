/**
 * Small helpers shared by the solar equipment parts (inverter, string box,
 * lithium pack, car charger): printed labels, lamps and cable runs.
 */
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { Material } from '../materials/Material';
import { Wire } from '../shapes/Wire';
import type { Vec3 } from '../types';
import { Decal } from './_em-kit';

export interface LabelProps {
  lines: readonly string[];
  width: number;
  height: number;
  position: Vec3;
  rotation?: Vec3;
  color?: string;
  background?: string;
}

/** A printed label or a screen: centred lines of text on a flat colour. */
export function Label({
  lines,
  width,
  height,
  position,
  rotation,
  color = '#1f2933',
  background = '#f4f4f0',
}: LabelProps) {
  const key = `${lines.join('|')} ${color} ${background}`;
  const map = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = color;
      const row = h / (lines.length + 0.4);
      lines.forEach((line, i) => {
        fitText(ctx, line, w / 2, row * (i + 0.75), w * 0.92, row * 0.75, {
          weight: i === 0 ? 700 : 500,
          family: FONT_SANS,
        });
      });
    },
    key,
    {
      width: 512,
      height: Math.max(64, Math.round((512 * height) / width)),
      fonts: [`700 40px ${FONT_SANS}`],
    },
  );
  return <Decal map={map} width={width} height={height} position={position} rotation={rotation} />;
}

/** A status lamp facing +Z. */
export function Lamp({
  position,
  color,
  on,
  radius = 3,
}: {
  position: Vec3;
  color: string;
  on: boolean;
  radius?: number;
}) {
  return (
    <mesh position={position} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[radius, radius, 1.6, 24]} />
      <meshStandardMaterial
        color={on ? color : '#4a4f55'}
        emissive={color}
        emissiveIntensity={on ? 1.4 : 0}
        roughness={0.35}
      />
    </mesh>
  );
}

/** An insulated cable along a path. */
export function Cable({
  points,
  color,
  radius = 3,
}: {
  points: Vec3[];
  color: string;
  radius?: number;
}) {
  return (
    <Wire points={points} radius={radius} bend={radius * 5}>
      <Material preset="pvc" color={color} />
    </Wire>
  );
}
