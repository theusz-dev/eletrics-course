/** A small panel meter with a printed title and a value, for teaching scenes. */
import { FONT_SANS, useCanvasTexture } from '../materials/textures';
import { Material } from '../materials/Material';
import type { Vec3 } from '../types';

export function Readout({
  title,
  value,
  position,
  width = 46,
}: {
  title: string;
  value: string;
  position: Vec3;
  width?: number;
}) {
  const height = width * 0.46;
  const face = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#eceef0';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1b1d21';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 ${h * 0.17}px ${FONT_SANS}`;
      ctx.fillText(title, w / 2, h * 0.16, w * 0.92);
      ctx.fillStyle = '#b9c7ab';
      ctx.fillRect(w * 0.06, h * 0.31, w * 0.88, h * 0.6);
      ctx.fillStyle = '#14180f';
      ctx.font = `700 ${h * 0.42}px ${FONT_SANS}`;
      ctx.fillText(value, w / 2, h * 0.63, w * 0.82);
    },
    `mostrador|${title}|${value}`,
    { width: 512, height: 236 },
  );
  return (
    <group position={position}>
      <group rotation={[-0.45, 0, 0]} position={[0, height / 2 + 1, 0]}>
        <mesh position={[0, 0, -4]}>
          <boxGeometry args={[width + 4, height + 4, 7]} />
          <Material preset="absBlack" color="#2b2d31" />
        </mesh>
        <mesh position={[0, 0, -0.4]}>
          <planeGeometry args={[width, height]} />
          <Material color="#ffffff" map={face} roughness={0.55} />
        </mesh>
      </group>
      <mesh position={[0, 1.5, -7]}>
        <boxGeometry args={[width * 0.8, 3, 16]} />
        <Material preset="absBlack" color="#2b2d31" />
      </mesh>
    </group>
  );
}
