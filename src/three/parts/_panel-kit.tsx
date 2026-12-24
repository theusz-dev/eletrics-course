/**
 * Building blocks of industrial control panel devices (contactor, overload
 * relay, motor circuit breaker, DIN rail, slotted duct, feed-through
 * terminals, 22 mm push buttons and pilot lights). Millimetres; every device
 * is drawn as mounted: Y up, front towards +Z and the back of the DIN rail
 * device on z = 0. Private to `parts/`.
 */
import { useMemo } from 'react';
import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  Path,
  PlaneGeometry,
  Shape,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Material } from '../materials/Material';
import { FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { Vec3 } from '../types';
import { extrudeAlongZ, mergeAll, screwHeadGeometry } from './_em-geometry';

/** Width of the 45 mm devices and pitch of their four terminal columns. */
export const DEVICE_W = 45;
export const COLUMNS = [-16.2, -5.4, 5.4, 16.2] as const;

/** Box between two corners, sharp edges. */
export function slab(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
): BufferGeometry {
  return new BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate(
    (x0 + x1) / 2,
    (y0 + y1) / 2,
    (z0 + z1) / 2,
  );
}

/** Box between two corners with rounded edges (moulded plastic). */
export function moulded(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  r = 0.8,
): BufferGeometry {
  const w = x1 - x0;
  const h = y1 - y0;
  const d = z1 - z0;
  return new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)).translate(
    (x0 + x1) / 2,
    (y0 + y1) / 2,
    (z0 + z1) / 2,
  );
}

/** Cylinder along +Z from z0 to z1. */
export function rodZ(
  r: number,
  x: number,
  y: number,
  z0: number,
  z1: number,
  segments = 28,
  rTop = r,
): BufferGeometry {
  return new CylinderGeometry(rTop, r, z1 - z0, segments)
    .rotateX(Math.PI / 2)
    .translate(x, y, (z0 + z1) / 2);
}

export interface Well {
  x: number;
  y: number;
  r: number;
}

/** Front plate with round screw wells, from z0 to z1. */
export function wellPlate(
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  wells: Well[],
  bevel = 0.5,
): BufferGeometry {
  const shape = new Shape();
  shape.moveTo(x0, y0);
  shape.lineTo(x1, y0);
  shape.lineTo(x1, y1);
  shape.lineTo(x0, y1);
  shape.closePath();
  for (const w of wells) {
    const hole = new Path();
    hole.absarc(w.x, w.y, w.r, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  return extrudeAlongZ(shape, z1 - z0, bevel, { curveSegments: 20 }).translate(0, 0, (z0 + z1) / 2);
}

/** Screw (combined slot and cross) facing +Z, with its shank and square washer. */
export function terminalScrew(x: number, y: number, z: number, r = 3): BufferGeometry[] {
  return [
    screwHeadGeometry(r, 2.4, 'combinada')
      .rotateX(Math.PI / 2)
      .translate(x, y, z + 1.1),
    rodZ(r * 0.5, x, y, z - 8, z + 1.2, 12),
    slab(x - r * 1.25, x + r * 1.25, y - r * 1.25, y + r * 1.25, z, z + 1.1),
    slab(x - r * 1.2, x + r * 1.2, y - r * 1.2, y + r * 1.2, z - 7, z - 4.6),
  ];
}

export interface PrintLabel {
  text?: string;
  /** Centre of the label. */
  at: Vec3;
  w: number;
  h: number;
  color?: string;
  background?: string;
  weight?: number;
  /** Side the label is printed on. */
  face?: 'front' | 'top' | 'right';
  /** Free drawing instead of text; units are millimetres, origin at the top left. */
  draw?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
}

const ATLAS = 1024;

/** Shelf-packs labels in a square atlas; returns pixels per millimetre and origins. */
function pack(labels: PrintLabel[]): { scale: number; at: [number, number][] } {
  for (let scale = 24; scale > 1; scale *= 0.94) {
    const at: [number, number][] = [];
    let x = 2;
    let y = 2;
    let row = 0;
    let fits = true;
    for (const l of labels) {
      const w = l.w * scale;
      const h = l.h * scale;
      if (x + w > ATLAS - 2) {
        x = 2;
        y += row + 3;
        row = 0;
      }
      if (x + w > ATLAS - 2 || y + h > ATLAS - 2) {
        fits = false;
        break;
      }
      at.push([x, y]);
      x += w + 3;
      row = Math.max(row, h);
    }
    if (fits) return { scale, at };
  }
  throw new Error('Rótulos demais para uma textura.');
}

/** All the printing of a device in one texture and one draw call. */
export function Print({
  labels,
  name,
  clip = false,
  roughness = 0.6,
}: {
  labels: PrintLabel[];
  /** Must change when the labels change. */
  name: string;
  clip?: boolean;
  roughness?: number;
}) {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `name` stands for the labels
  const layout = useMemo(() => pack(labels), [name]);
  const map = useCanvasTexture(
    (ctx) => {
      ctx.clearRect(0, 0, ATLAS, ATLAS);
      labels.forEach((l, i) => {
        const [x, y] = layout.at[i]!;
        const s = layout.scale;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, l.w * s, l.h * s);
        ctx.clip();
        ctx.translate(x, y);
        if (l.background) {
          ctx.fillStyle = l.background;
          ctx.fillRect(0, 0, l.w * s, l.h * s);
        }
        ctx.fillStyle = l.color ?? '#23262b';
        ctx.strokeStyle = l.color ?? '#23262b';
        if (l.text)
          fitText(ctx, l.text, (l.w * s) / 2, l.h * s * 0.53, l.w * s * 0.96, l.h * s * 0.9, {
            weight: l.weight ?? 700,
          });
        if (l.draw) {
          ctx.scale(s, s);
          l.draw(ctx, l.w, l.h);
        }
        ctx.restore();
      });
    },
    `print|${name}`,
    { width: ATLAS, height: ATLAS, fonts: [`700 40px ${FONT_SANS}`] },
  );
  const geometry = useDisposable(
    () =>
      mergeAll(
        labels.map((l, i) => {
          const [x, y] = layout.at[i]!;
          const s = layout.scale;
          const g = new PlaneGeometry(l.w, l.h);
          const uv = g.attributes.uv!;
          for (let k = 0; k < uv.count; k++)
            uv.setXY(
              k,
              (x + uv.getX(k) * l.w * s) / ATLAS,
              1 - (y + (1 - uv.getY(k)) * l.h * s) / ATLAS,
            );
          if (l.face === 'top') g.rotateX(-Math.PI / 2);
          if (l.face === 'right') g.rotateY(Math.PI / 2);
          return g.translate(...l.at);
        }),
      ),
    [name],
  );
  return (
    <mesh geometry={geometry} renderOrder={2}>
      <Material
        color="#ffffff"
        map={map}
        transparent
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-4}
        polygonOffsetUnits={-4}
        roughness={roughness}
        clip={clip}
      />
    </mesh>
  );
}

/** Draws text in millimetres inside a `PrintLabel.draw`. */
export function mmText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  align: CanvasTextAlign = 'center',
  weight = 700,
) {
  // Canvas fonts under 1 px are unreliable: draw at 20× and scale down.
  ctx.save();
  ctx.scale(0.05, 0.05);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = `${weight} ${size * 20}px ${FONT_SANS}`;
  ctx.fillText(text, x * 20, y * 20);
  ctx.restore();
}
