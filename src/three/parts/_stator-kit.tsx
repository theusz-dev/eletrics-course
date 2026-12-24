/**
 * Open stator shared by the rotating-field and stepper models of module 8: a
 * laminated ring with teeth pointing inwards, copper coils wound on them and
 * a wooden stand. The axis is horizontal (Z), so the teeth face the camera
 * like the drawings of the lessons: 0° to the right, 90° up.
 */
import { useMemo } from 'react';
import { Shape } from 'three';
import { Material } from '../materials/Material';
import { getNoiseTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import { extrudeAlongZ } from './_em-geometry';
import { polar, toothCoil } from './_motor-geometry';
import { useTurnsTexture } from './_power-shared';
import { RoundedBox, useWoodTexture } from './_lesson-scene-kit';

export interface StatorSize {
  /** Teeth, evenly spaced from `first` degrees. */
  teeth: number;
  first: number;
  /** Bore, back of the slots and outside radius (mm). */
  bore: number;
  slot: number;
  outer: number;
  /** Tooth width, and the wider shoe that faces the rotor. */
  tooth: number;
  shoe: number;
  /** Stack length along Z. */
  depth: number;
}

const DEG = Math.PI / 180;

function statorShape(s: StatorSize): Shape {
  const shape = new Shape();
  shape.absarc(0, 0, s.outer, 0, Math.PI * 2, false);
  const hole = new Shape();
  const step = 360 / s.teeth;
  const at = (r: number, deg: number) => polar(r, deg * DEG);
  const wide = (w: number, r: number) => Math.asin(w / 2 / r) / DEG;
  const points: [number, number][] = [];
  for (let k = 0; k < s.teeth; k++) {
    const a = s.first + k * step;
    // Shoe along the bore, neck of the tooth, then the slot to the next tooth.
    const shoe = wide(s.shoe, s.bore);
    for (let i = 0; i <= 8; i++) points.push(at(s.bore, a - shoe + (2 * shoe * i) / 8));
    const lip = s.bore + 4;
    points.push(at(lip, a + wide(s.shoe, lip)));
    points.push(at(lip + 2, a + wide(s.tooth, lip + 2)));
    const root = wide(s.tooth, s.slot);
    for (let i = 0; i <= 10; i++) points.push(at(s.slot, a + root + ((step - 2 * root) * i) / 10));
    points.push(at(lip + 2, a + step - wide(s.tooth, lip + 2)));
    points.push(at(lip, a + step - wide(s.shoe, lip)));
  }
  points.forEach(([x, y], i) => (i ? hole.lineTo(x, y) : hole.moveTo(x, y)));
  hole.closePath();
  shape.holes.push(hole);
  return shape;
}

/** Laminated core on its stand; children go in the stator's own space (axis at the origin). */
export function Stator({ size, height }: { size: StatorSize; height: number }) {
  const core = useDisposable(
    () => extrudeAlongZ(statorShape(size), size.depth, 0.5, { curveSegments: 72 }),
    [size],
  );
  const wood = useWoodTexture('#8f5f39');
  const plates = useMemo(() => {
    const n = 7;
    return Array.from({ length: n }, (_, k) => ((k + 1) / (n + 1) - 0.5) * size.depth);
  }, [size.depth]);
  return (
    <>
      <mesh geometry={core} castShadow receiveShadow>
        <Material
          preset="siliconSteel"
          color="#8d9298"
          roughness={0.42}
          roughnessMap={getNoiseTexture()}
        />
      </mesh>
      {/* Edges of the laminations on the outside. */}
      {plates.map((z) => (
        <mesh key={z} position={[0, 0, z]}>
          <torusGeometry args={[size.outer, 0.22, 6, 96]} />
          <Material preset="siliconSteel" color="#4b4f54" />
        </mesh>
      ))}
      <group position={[0, -height, 0]}>
        <RoundedBox
          size={[size.outer * 1.9, 9, size.depth + 46]}
          radius={2.4}
          position={[0, 4.5, 0]}
        >
          <Material color="#ffffff" map={wood} roughness={0.5} clearcoat={0.35} />
        </RoundedBox>
        {[-1, 1].map((s) => (
          <RoundedBox
            key={s}
            size={[14, height - size.outer * 0.72, size.depth * 0.8]}
            radius={1.6}
            position={[s * size.outer * 0.62, 8 + (height - size.outer * 0.72) / 2, 0]}
          >
            <Material preset="aluminum" />
          </RoundedBox>
        ))}
      </group>
    </>
  );
}

/** Coil on the tooth at `angle` degrees; `level` (0 to 1) lights its enamel in `color`. */
export function ToothCoil({
  size,
  angle,
  color,
  level,
}: {
  size: StatorSize;
  angle: number;
  color: string;
  level: number;
}) {
  const turns = useTurnsTexture('color');
  const bump = useTurnsTexture('bump');
  const geometry = useDisposable(() => {
    const g = toothCoil({
      width: size.tooth + 1.5,
      length: size.depth + 1.5,
      build: Math.min(9, (size.slot - size.bore) * 0.28),
      r0: size.bore + 7,
      r1: size.slot - 2,
      angle: 0,
      y: 0,
      wire: 1,
    });
    // The helper winds around teeth in the XZ plane: turn its axis from Y to Z.
    g.rotateX(Math.PI / 2);
    return g;
  }, [size]);
  return (
    <mesh geometry={geometry} rotation={[0, 0, angle * DEG]} castShadow>
      <Material
        preset="magnetWire"
        color="#ffffff"
        map={turns}
        bumpMap={bump}
        bumpScale={0.6}
        emissive={color}
        emissiveIntensity={level * 0.75}
      />
    </mesh>
  );
}
