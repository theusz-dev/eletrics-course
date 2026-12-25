/**
 * Helpers shared by the kitchen and laundry appliances (blender, washing
 * machine): stacks of real laminations, corrugated hoses and the texture of
 * running water. Private to `parts/` (the leading `_` keeps it out of the
 * part registry).
 */
import type { BufferGeometry, Shape } from 'three';
import { useCanvasTexture } from '../materials/textures';
import { smoothPath, tube } from '../shapes/geometry';
import type { Vec3 } from '../types';
import { mergeAll } from './_em-geometry';
import { extrudeY } from './_motor-geometry';
import { seeded } from './_power-shared';

/**
 * A stack of `count` separate sheets along Y from `y0`, every `pitch` mm. The
 * gaps read as lamination lines on the outside and on the cut face.
 */
export function laminations(
  shape: Shape,
  y0: number,
  count: number,
  pitch: number,
  fill = 0.82,
): BufferGeometry {
  return mergeAll(
    Array.from({ length: count }, (_, i) =>
      extrudeY(shape, y0 + i * pitch, y0 + (i + fill) * pitch, { curveSegments: 6 }),
    ),
  );
}

/** A ribbed hose: a tube whose rings alternate between two radii every half `pitch`. */
export function corrugatedHose(
  points: Vec3[],
  radius: number,
  pitch = 8,
  radial = 12,
): BufferGeometry {
  const path = smoothPath(points, 0.5);
  const segments = Math.min(Math.round((path.getLength() / pitch) * 2), 400);
  const g = tube(path, radius, { radial, segments });
  const position = g.attributes.position!;
  const normal = g.attributes.normal!;
  const depth = Math.min(radius * 0.16, pitch * 0.35);
  for (let i = 0; i < position.count; i++) {
    if (Math.floor(i / (radial + 1)) % 2 === 0) continue;
    position.setXYZ(
      i,
      position.getX(i) - normal.getX(i) * depth,
      position.getY(i) - normal.getY(i) * depth,
      position.getZ(i) - normal.getZ(i) * depth,
    );
  }
  g.computeVertexNormals();
  return g;
}

/** Streaks of running water; scroll `offset` to make it flow (U or V, both tile). */
export function useWaterTexture(along: 'u' | 'v') {
  return useCanvasTexture(
    (ctx, w, h) => {
      const random = seeded(23);
      ctx.fillStyle = '#6db7e6';
      ctx.fillRect(0, 0, w, h);
      if (along === 'u') {
        ctx.translate(w, 0);
        ctx.rotate(Math.PI / 2);
      }
      for (let i = 0; i < 46; i++) {
        ctx.fillStyle = random() > 0.45 ? 'rgba(255,255,255,0.55)' : 'rgba(32,110,170,0.45)';
        const x = random() * w;
        const y = random() * h;
        const l = h * (0.12 + random() * 0.3);
        // Drawn twice, so the streaks go on over the seam of the tile.
        ctx.fillRect(x, y, 2 + random() * 5, l);
        ctx.fillRect(x, y - h, 2 + random() * 5, l);
      }
    },
    `agua|${along}`,
    { width: 128, height: 128, repeat: true },
  );
}
