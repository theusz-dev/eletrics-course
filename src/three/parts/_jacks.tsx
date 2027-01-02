/**
 * Board connectors with a real opening: the single USB-A receptacle and the
 * RJ45 jack with its magnetics inside. Both rest on y = 0 and open towards +Z,
 * with the mouth at z = 0. Dimensions from common through-hole parts
 * (USB-A 13,2 × 6,8 mm with a 14 mm shell; RJ45 16 × 13,5 × 21,3 mm).
 */
import { ExtrudeGeometry, Path, Shape } from 'three';
import { emission, GlowSprite } from '../fx/glow';
import { Material } from '../materials/Material';
import { useDisposable } from '../shapes/Wire';
import { mergeAll } from './_em-geometry';
import { box } from './_mcu-parts';

/** Rounded rectangle on XY, traced in the given path. */
function frame<T extends Path>(path: T, x0: number, x1: number, y0: number, y1: number, r: number) {
  path.moveTo(x0 + r, y0);
  path.lineTo(x1 - r, y0);
  path.quadraticCurveTo(x1, y0, x1, y0 + r);
  path.lineTo(x1, y1 - r);
  path.quadraticCurveTo(x1, y1, x1 - r, y1);
  path.lineTo(x0 + r, y1);
  path.quadraticCurveTo(x0, y1, x0, y1 - r);
  path.lineTo(x0, y0 + r);
  path.quadraticCurveTo(x0, y0, x0 + r, y0);
  return path;
}

const tubeAlongZ = (shape: Shape, depth: number, bevel = 0) =>
  new ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
    curveSegments: 5,
  }).translate(0, 0, -depth + bevel);

/** Stamped sheet metal, without the cloudy handling marks of a large part. */
const Sheet = () => <Material color="#c3c7cb" metalness={0.86} roughness={0.34} grain={0} />;

export const USB_A = { w: 13.2, h: 6.8, d: 14 };

export function UsbAJack({ color = '#17181b' }: { color?: string }) {
  const { w, h, d } = USB_A;
  const shell = useDisposable(() => {
    const s = frame(new Shape(), -w / 2, w / 2, 0, h, 0.7);
    s.holes.push(frame(new Path(), -w / 2 + 0.35, w / 2 - 0.35, 0.35, h - 0.35, 0.45));
    // The mouth flares out a little, and two springs press on the plug's shell.
    const lip = frame(new Shape(), -w / 2 - 0.45, w / 2 + 0.45, -0.1, h + 0.45, 1);
    lip.holes.push(frame(new Path(), -w / 2 + 0.25, w / 2 - 0.25, 0.3, h - 0.3, 0.5));
    return mergeAll([
      tubeAlongZ(s, d),
      tubeAlongZ(lip, 0.45, 0.1),
      box(w - 0.4, h - 0.4, 0.4, 0, 0.2, -d + 0.2),
      ...[-3.1, 3.1].map((x) => box(1.9, 0.25, 6, x, h - 0.75, -4.2)),
    ]);
  }, []);
  const slots = useDisposable(
    () => mergeAll([-3.1, 3.1].map((x) => box(2.5, 0.03, 7, x, h, -4.6))),
    [],
  );
  const tongue = useDisposable(
    () =>
      mergeAll([box(11.1, 1.85, d - 2, 0, 3.55, -d / 2 - 0.3), box(w - 1, 5.9, 1, 0, 0.4, -d + 1)]),
    [],
  );
  const contacts = useDisposable(
    () => mergeAll([-3.5, -1, 1, 3.5].map((x) => box(1, 0.14, d - 5, x, 3.43, -d / 2 + 0.2))),
    [],
  );
  return (
    <group>
      <mesh geometry={shell}>
        <Sheet />
      </mesh>
      <mesh geometry={slots}>
        <Material color="#3b3f45" roughness={0.6} metalness={0.4} grain={0} />
      </mesh>
      <mesh geometry={tongue}>
        <Material preset="pbtBlack" color={color} />
      </mesh>
      <mesh geometry={contacts}>
        <Material preset="gold" grain={0} />
      </mesh>
    </group>
  );
}

export const RJ45_JACK = { w: 16, h: 13.5, d: 21.3 };

export function Rj45Jack({ link = 0, traffic = 0 }: { link?: number; traffic?: number }) {
  const { w, h, d } = RJ45_JACK;
  const body = useDisposable(() => {
    // The opening of an 8P8C plug: the plug's body and the two steps of its latch.
    const s = frame(new Shape(), -w / 2 + 0.3, w / 2 - 0.3, 0.1, h - 0.3, 0.3);
    const o = new Path();
    const y0 = 1.9;
    const y1 = 8.7;
    (
      [
        [-5.9, y0],
        [5.9, y0],
        [5.9, y1],
        [3.1, y1],
        [3.1, y1 + 1.5],
        [1.7, y1 + 1.5],
        [1.7, y1 + 2.9],
        [-1.7, y1 + 2.9],
        [-1.7, y1 + 1.5],
        [-3.1, y1 + 1.5],
        [-3.1, y1],
        [-5.9, y1],
      ] as const
    ).forEach(([x, y], i) => (i ? o.lineTo(x, y) : o.moveTo(x, y)));
    o.closePath();
    s.holes.push(o);
    return mergeAll([tubeAlongZ(s, 12, 0.12), box(w - 0.8, h - 0.6, 1, 0, 0.1, -12.3)]);
  }, []);
  const shell = useDisposable(() => {
    const s = frame(new Shape(), -w / 2, w / 2, 0, h, 0.4);
    s.holes.push(frame(new Path(), -w / 2 + 0.3, w / 2 - 0.3, 0.05, h - 0.3, 0.3));
    return mergeAll([
      tubeAlongZ(s, d - 0.5).translate(0, 0, -0.5),
      box(w - 0.2, h - 0.2, 0.4, 0, 0.1, -d + 0.2),
      // Grounding springs on the sides and on top.
      ...[-1, 1].map((k) => box(0.3, 1.8, 6, k * (w / 2 + 0.25), 5.6, -4.6)),
      ...[-4.2, 4.2].map((x) => box(1.8, 0.3, 6, x, h + 0.1, -4.6)),
    ]);
  }, []);
  const contacts = useDisposable(
    () =>
      mergeAll(
        Array.from({ length: 8 }, (_, i) =>
          box(0.42, 0.3, 8.4, 0, 0, 0)
            .rotateX(-0.36)
            .translate((i - 3.5) * 1.02, 3.1, -6.6),
        ),
      ),
    [],
  );
  const window = (x: number, color: string, level: number) => (
    <group position={[x, 11.4, 0.02]}>
      <mesh>
        <boxGeometry args={[3.1, 1.9, 0.5]} />
        <Material
          color={level ? color : '#8f9a86'}
          roughness={0.25}
          {...emission(color, level * 0.35)}
        />
      </mesh>
      <GlowSprite color={color} intensity={level} size={10} position={[0, 0, 0.6]} />
    </group>
  );
  return (
    <group>
      <mesh geometry={shell}>
        <Sheet />
      </mesh>
      <mesh geometry={body}>
        <Material preset="pbtBlack" />
      </mesh>
      <mesh geometry={contacts}>
        <Material preset="gold" grain={0} />
      </mesh>
      {window(-5.6, '#46e07a', link)}
      {window(5.6, '#ffb028', traffic)}
    </group>
  );
}
