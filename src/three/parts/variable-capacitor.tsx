/**
 * Air-dielectric tuning capacitor of a medium-wave radio (single gang, about
 * 10 to 365 pF, the classic value): a steel frame, a stack of fixed
 * half-moon aluminium plates (stator) on insulating strips and a stack of
 * plates on the shaft (rotor) that slide in between them. Typical sizes:
 * frame 36 × 34 × 40 mm, plates of 15 mm radius, 0,4 mm thick, 0,6 mm of air
 * between each rotor and stator plate, shaft of 6 mm. `turn` is the shaft
 * angle in degrees: 0 = rotor fully inside (maximum capacitance), 180 = out.
 */
import { useMemo } from 'react';
import { ExtrudeGeometry, Shape } from 'three';
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';

export interface VariableCapacitorProps {
  /** Shaft angle in degrees (0 = plates fully meshed). */
  turn?: number;
}

const FRAME = { w: 36, h: 34, depth: 40, t: 1.2 };
const SHAFT_Y = 19;
const PLATE = { r: 15, t: 0.4, gap: 0.6, hole: 3.4 };
const ROTOR_PLATES = 12;
const C_MIN = 10e-12;
const C_MAX = 365e-12;
const PITCH = 2 * (PLATE.t + PLATE.gap);

/** Capacitance (F) at a shaft angle: the overlap shrinks linearly with the angle. */
export function capacitanceAt(turn: number): number {
  const mesh = 1 - Math.min(Math.max(turn, 0), 180) / 180;
  return C_MIN + (C_MAX - C_MIN) * mesh;
}

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return { turn: Math.min(Math.max(Number(p.turn), 0), 180) };
};

/** Half-moon plate in the xy plane, flat side on the x axis, centre at the origin. */
function halfMoon(r: number, notch: number) {
  const s = new Shape();
  s.moveTo(-r, 0);
  s.absarc(0, 0, r, Math.PI, 2 * Math.PI, false);
  s.lineTo(notch, 0);
  s.absarc(0, 0, notch, 0, Math.PI, true);
  s.lineTo(-r, 0);
  return s;
}

export const meta: PartMeta = {
  id: 'variable-capacitor',
  label: 'Capacitor variável de sintonia',
  category: 'passivos',
  summary:
    'Capacitor variável com dielétrico de ar, como o dos rádios antigos: placas fixas e placas no eixo que entram entre elas. Girar o eixo muda a capacitância de cerca de 10 pF a 365 pF e sintoniza a estação.',
  defaults: { turn: 60 },
  controls: {
    turn: { kind: 'number', label: 'Ângulo do eixo', min: 0, max: 180, step: 5, unit: '°' },
  },
  annotations: [
    { at: [0, 0, 0], anchor: 'cv-rotor', text: 'Rotor: placas presas no eixo, ligadas à carcaça' },
    { at: [0, 0, 0], anchor: 'cv-stator', text: 'Estator: placas fixas, isoladas da carcaça' },
    { at: [0, 0, 0], anchor: 'cv-shaft', text: 'Eixo: o botão do dial vai aqui' },
    { at: [0, 0, 0], anchor: 'cv-strip', text: 'Barra isolante que segura o estator' },
    {
      at: [0, 0, 0],
      anchor: 'cv-air',
      text: 'O dielétrico é o ar entre as placas',
      exploded: true,
    },
  ],
  explode: true,
  describe: (props) => {
    const p = resolve(props);
    const c = capacitanceAt(p.turn) * 1e12;
    return `Capacitor variável de sintonia com carcaça de aço de 36 × 34 mm. Doze placas de alumínio em meia-lua presas no eixo entram entre as placas fixas, sem encostar. Com o eixo a ${formatNumber(Math.round(p.turn), 3)}°, a capacitância é de cerca de ${formatNumber(Math.round(c), 3)} pF (de 10 pF, todo aberto, a 365 pF, todo fechado).`;
  },
  view: [0.8, 0.55, 1],
};

export default function VariableCapacitor(props: VariableCapacitorProps) {
  const p = resolve(props as PartProps);
  const plate = useDisposable(
    () =>
      new ExtrudeGeometry(halfMoon(PLATE.r, PLATE.hole), {
        depth: PLATE.t,
        bevelEnabled: false,
        curveSegments: 40,
      }),
    [],
  );
  const stator = useDisposable(
    () =>
      new ExtrudeGeometry(halfMoon(PLATE.r + 0.8, PLATE.hole + 1.2), {
        depth: PLATE.t,
        bevelEnabled: false,
        curveSegments: 40,
      }),
    [],
  );
  const first = -((ROTOR_PLATES - 1) * PITCH) / 2;
  const zs = useMemo(
    () => Array.from({ length: ROTOR_PLATES }, (_, k) => first + k * PITCH),
    [first],
  );
  // Stator plates hang under the shaft; the rotor turns up out of them.
  const angle = (p.turn * Math.PI) / 180;

  return (
    <group>
      {/* Frame: front and back plates, base and the top bridge. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, FRAME.h / 2, (side * FRAME.depth) / 2]}>
          <boxGeometry args={[FRAME.w, FRAME.h, FRAME.t]} />
          <Material preset="zinc" />
        </mesh>
      ))}
      <mesh position={[0, FRAME.t / 2, 0]}>
        <boxGeometry args={[FRAME.w, FRAME.t, FRAME.depth]} />
        <Material preset="zinc" />
      </mesh>
      {/* Insulating strips that carry the stator. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (PLATE.r + 1.5), 6, 0]}>
          <boxGeometry args={[2.4, 3, FRAME.depth - 2]} />
          <Material preset="ceramicWhite" />
        </mesh>
      ))}
      <Anchor name="cv-strip" position={[PLATE.r + 1.5, 7.5, FRAME.depth / 2 - 6]} />
      {/* Stator: one plate in each gap, below the shaft, flat side up. */}
      <Explode offset={[0, -14, 0]}>
        <group position={[0, SHAFT_Y, 0]} rotation={[0, 0, 0]}>
          {zs.slice(0, -1).map((z, k) => (
            <mesh key={k} geometry={stator} position={[0, 0, z + PITCH / 2 - PLATE.t / 2]}>
              <Material preset="aluminum" />
            </mesh>
          ))}
          {/* Lugs from the stator down to the strips. */}
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * (PLATE.r + 0.6), -SHAFT_Y / 2 + 6, 0]}>
              <boxGeometry args={[1, SHAFT_Y - 10, (ROTOR_PLATES - 1) * PITCH]} />
              <Material preset="aluminum" />
            </mesh>
          ))}
          <Anchor
            name="cv-stator"
            position={[-PLATE.r * 0.6, -PLATE.r * 0.6, FRAME.depth / 2 - 8]}
          />
          <Anchor name="cv-air" position={[0, -PLATE.r * 0.5, 0]} />
        </group>
      </Explode>
      {/* Rotor: plates on the shaft; at 0° they sit inside the stator. */}
      <Explode offset={[0, 16, 0]}>
        <group position={[0, SHAFT_Y, 0]}>
          <group rotation={[0, 0, angle]}>
            {zs.map((z, k) => (
              <mesh key={k} geometry={plate} position={[0, 0, z - PLATE.t / 2]}>
                <Material preset="brushedAluminum" />
              </mesh>
            ))}
            <Anchor name="cv-rotor" position={[PLATE.r * 0.4, -PLATE.r * 0.7, first]} />
          </group>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 6]}>
            <cylinderGeometry args={[3, 3, FRAME.depth + 12, 28]} />
            <Material preset="steel" />
          </mesh>
          <Anchor name="cv-shaft" position={[0, 0, FRAME.depth / 2 + 12]} />
        </group>
      </Explode>
      {/* Solder lugs: rotor (frame) and stator. */}
      <mesh position={[-FRAME.w / 2 + 3, 2, FRAME.depth / 2 + 0.8]}>
        <boxGeometry args={[2.5, 4, 0.4]} />
        <Material preset="tin" />
      </mesh>
      <mesh position={[PLATE.r + 1.5, 2, FRAME.depth / 2 - 1]}>
        <boxGeometry args={[2.5, 5, 0.4]} />
        <Material preset="tin" />
      </mesh>
    </group>
  );
}
