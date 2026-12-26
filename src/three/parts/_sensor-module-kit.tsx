/**
 * Shared pieces of the small sensor breakout boards (accelerometer, MEMS
 * microphone): a row of male pins soldered under the board with its black
 * spacer, so the board stands on the pin tips the way it sits on a
 * breadboard, and the tiny SMD parts merged by material to keep the draw
 * calls low. Units in mm, layout coordinates from the board's top-left
 * corner (see pcb/layout.ts).
 */
import { BoxGeometry, BufferGeometry } from 'three';
import { Material } from '../materials/Material';
import type { Point } from '../pcb/layout';
import type { Vec3 } from '../types';
import { useDisposable } from '../shapes/Wire';
import { mergeAll, roundedBox } from './_em-geometry';

export const PIN_PITCH = 2.54;
/** Pin length under the spacer, spacer height and pin above the board (mm). */
export const PIN_BELOW = 3;
export const SPACER = 2.5;
export const PIN_ABOVE = 0.9;
/** Height of the board's bottom face when it stands on its pins. */
export const BOARD_Y = PIN_BELOW + SPACER;

/** Box from y = 0 to h, centred on (x, z). */
export function box(
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
): BufferGeometry {
  return new BoxGeometry(w, h, d).translate(x, y + h / 2, z);
}

export interface Board {
  width: number;
  height: number;
  thickness: number;
}

/** Layout point → part space at height y (the board centred in X and Z). */
export const at = (b: Board, [x, y]: Point, h: number): Vec3 => [
  x - b.width / 2,
  h,
  y - b.height / 2,
];

/** Male header pins under the board, with the spacer and the solder on top. */
export function HeaderPins({ board, pins }: { board: Board; pins: Point[] }) {
  const top = BOARD_Y + board.thickness;
  const metal = useDisposable(
    () =>
      mergeAll(
        pins.map((p) => {
          const [x, , z] = at(board, p, 0);
          return box(0.64, top + PIN_ABOVE, 0.64, x, 0, z);
        }),
      ),
    [board, pins],
  );
  const solder = useDisposable(
    () =>
      mergeAll(
        pins.map((p) => {
          const [x, , z] = at(board, p, 0);
          return roundedBox(1.5, 0.55, 1.5, 0.7, 0.25).translate(x, top, z);
        }),
      ),
    [board, pins],
  );
  const spacer = useDisposable(() => {
    const xs = pins.map((p) => at(board, p, 0)[0]);
    const zs = pins.map((p) => at(board, p, 0)[2]);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const z0 = Math.min(...zs);
    const z1 = Math.max(...zs);
    return box(x1 - x0 + 2.5, SPACER, z1 - z0 + 2.5, (x0 + x1) / 2, PIN_BELOW, (z0 + z1) / 2);
  }, [board, pins]);
  return (
    <group>
      <mesh geometry={metal}>
        <Material preset="tin" />
      </mesh>
      <mesh geometry={solder}>
        <Material preset="solder" />
      </mesh>
      <mesh geometry={spacer}>
        <Material preset="pbtBlack" />
      </mesh>
    </group>
  );
}

export interface Smd {
  at: Point;
  /** 0402 or 0603 chip resistor/capacitor, or a SOT-23 (5 leads) regulator. */
  kind: 'r' | 'c' | 'reg' | 'led';
  /** Rotated 90°. */
  turn?: boolean;
}

const SIZES = {
  r: { l: 1.6, w: 0.8, h: 0.45 },
  c: { l: 1.6, w: 0.8, h: 0.8 },
  led: { l: 1.6, w: 0.8, h: 0.6 },
  reg: { l: 2.9, w: 1.6, h: 1.1 },
};

/** Small SMD parts on the top of the board, merged by material. `y` is the board's top. */
export function SmdParts({
  board,
  parts,
  y,
  led = '#ff3b30',
}: {
  board: Board;
  parts: Smd[];
  y: number;
  led?: string;
}) {
  // mergeAll needs at least one geometry: an empty group gets an empty one and no mesh.
  const build = (kinds: Smd['kind'][]) => {
    const list = parts.filter((p) => kinds.includes(p.kind));
    if (list.length === 0) return new BufferGeometry();
    return mergeAll(
      list.map((p) => {
        const s = SIZES[p.kind];
        const [x, , z] = at(board, p.at, 0);
        const body = s.l - (p.kind === 'reg' ? 0 : 0.5);
        return p.turn ? box(s.w, s.h, body, x, y, z) : box(body, s.h, s.w, x, y, z);
      }),
    );
  };
  const has = (kinds: Smd['kind'][]) => parts.some((p) => kinds.includes(p.kind));
  const black = useDisposable(() => build(['r', 'reg']), [board, parts, y]);
  const tan = useDisposable(() => build(['c']), [board, parts, y]);
  const lens = useDisposable(() => build(['led']), [board, parts, y]);
  const ends = useDisposable(
    () =>
      mergeAll(
        parts
          .filter((p) => p.kind !== 'reg')
          .flatMap((p) => {
            const s = SIZES[p.kind];
            const [x, , z] = at(board, p.at, 0);
            return [-1, 1].map((k) =>
              p.turn
                ? box(s.w, s.h + 0.02, 0.26, x, y, z + k * (s.l / 2 - 0.13))
                : box(0.26, s.h + 0.02, s.w, x + k * (s.l / 2 - 0.13), y, z),
            );
          }),
      ),
    [board, parts, y],
  );
  return (
    <group>
      {has(['r', 'reg']) && (
        <mesh geometry={black}>
          <Material preset="epoxyBlack" />
        </mesh>
      )}
      {has(['c']) && (
        <mesh geometry={tan}>
          <Material color="#b59a72" roughness={0.6} />
        </mesh>
      )}
      {has(['led']) && (
        <mesh geometry={lens}>
          <Material color={led} roughness={0.3} />
        </mesh>
      )}
      <mesh geometry={ends}>
        <Material preset="tin" />
      </mesh>
    </group>
  );
}
