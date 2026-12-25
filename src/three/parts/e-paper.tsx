/**
 * A slice of electrophoretic paper, magnified (lesson 34.7): the backplane
 * with three pixel electrodes, a layer of microcapsules in a clear binder
 * and the transparent common electrode with the front sheet. Each capsule
 * holds white particles with positive charge and black ones with negative
 * charge, in a clear fluid; `pixel1` to `pixel3` say how far the white
 * particles of the capsules over each electrode moved to the top (1 = white
 * seen from the front). Sizes are a diagram: a real capsule is about 40 µm.
 */
import { SphereGeometry } from 'three';
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { Instances, level, Slab } from './_display-kit';

export interface EPaperProps {
  pixel1?: number;
  pixel2?: number;
  pixel3?: number;
}

const PIXEL = 32;
const W = 3 * PIXEL;
const DEPTH = 64;
const R = 6.6;
const CAPSULE_Y = 16;
/** Capsule centres: four rows of capsules, alternately offset. */
const CAPSULES: Vec3[] = (() => {
  const out: Vec3[] = [];
  for (let row = 0; row < 4; row++)
    for (let c = 0; c < 7; c++) {
      const x = -W / 2 + R + 0.6 + c * 13.6 + (row % 2) * 4.5;
      if (x > W / 2 - R) continue;
      out.push([x, CAPSULE_Y + ((row * 7) % 3) * 0.5, -DEPTH / 2 + 9 + row * 15.5]);
    }
  return out;
})();
/** Particle offsets inside a capsule (unit sphere, flattened), the same on every page. */
const OFFSETS: Vec3[] = Array.from({ length: 18 }, (_, i) => {
  const a = i * 2.39996;
  const r = Math.sqrt((i + 0.5) / 18);
  return [Math.cos(a) * r * 0.78, ((i * 7) % 5) / 5 - 0.4, Math.sin(a) * r * 0.78];
});

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return [level(p.pixel1, 1), level(p.pixel2, 0), level(p.pixel3, 0.5)] as const;
};

export const meta: PartMeta = {
  id: 'e-paper',
  label: 'Papel eletrônico ampliado',
  category: 'saidas',
  summary:
    'Um pedaço de papel eletrônico ampliado: eletrodos de três pixels, microcápsulas com partículas brancas e pretas carregadas e o eletrodo transparente da frente.',
  defaults: { pixel1: 1, pixel2: 0, pixel3: 0.5 },
  controls: {
    pixel1: {
      kind: 'number',
      label: 'Pixel 1 (0 = preto, 1 = branco)',
      min: 0,
      max: 1,
      step: 0.05,
    },
    pixel2: {
      kind: 'number',
      label: 'Pixel 2 (0 = preto, 1 = branco)',
      min: 0,
      max: 1,
      step: 0.05,
    },
    pixel3: {
      kind: 'number',
      label: 'Pixel 3 (0 = preto, 1 = branco)',
      min: 0,
      max: 1,
      step: 0.05,
    },
  },
  annotations: [
    { at: [0, 0, 0], anchor: 'ep-front', text: 'Eletrodo comum transparente e folha da frente' },
    { at: [0, 0, 0], anchor: 'ep-capsule', text: 'Microcápsula com fluido transparente' },
    { at: [0, 0, 0], anchor: 'ep-white', text: 'Partículas brancas, carga positiva' },
    { at: [0, 0, 0], anchor: 'ep-black', text: 'Partículas pretas, carga negativa' },
    { at: [0, 0, 0], anchor: 'ep-electrode', text: 'Eletrodo de um pixel, ligado a um transistor' },
  ],
  explode: true,
  describe: (props) => {
    const px = read(props);
    const name = (w: number) =>
      w > 0.9
        ? 'branco'
        : w < 0.1
          ? 'preto'
          : `cinza (${formatNumber(Math.round(w * 100), 3)} % branco)`;
    return `Papel eletrônico ampliado com três pixels: ${px.map((w, i) => `pixel ${i + 1} ${name(w)}`).join(', ')}. Em cada microcápsula, as partículas brancas, positivas, e as pretas, negativas, ficam do lado para onde o campo elétrico as empurrou, e ali permanecem sem energia.`;
  },
  view: [0.4, 0.5, 1.1],
  ground: 'nenhum',
  stage: { margin: 1.15 },
};

export default function EPaper(props: EPaperProps) {
  const px = read(props as PartProps);
  const ball = useDisposable(() => new SphereGeometry(1, 16, 12), []);
  const shell = useDisposable(() => new SphereGeometry(R, 28, 20), []);

  const whites: { at: Vec3; scale: number }[] = [];
  const blacks: { at: Vec3; scale: number }[] = [];
  CAPSULES.forEach(([cx, cy, cz]) => {
    const pixel = Math.min(2, Math.max(0, Math.floor((cx + W / 2) / PIXEL)));
    const w = px[pixel]!;
    // White cloud centre goes from the bottom (−) to the top (+) of the capsule.
    const yw = cy + (w - 0.5) * 2 * R * 0.5;
    const yb = cy - (w - 0.5) * 2 * R * 0.5;
    OFFSETS.forEach(([ox, oy, oz], i) => {
      const spread = R * 0.62;
      whites.push({ at: [cx + ox * spread, yw + oy * R * 0.32, cz + oz * spread], scale: 1.05 });
      const j = OFFSETS[(i + 7) % OFFSETS.length]!;
      blacks.push({
        at: [cx - j[0] * spread, yb - j[1] * R * 0.32, cz - j[2] * spread],
        scale: 1.05,
      });
    });
  });

  return (
    <group>
      <Explode offset={[0, -22, 0]}>
        <Slab size={[W + 4, DEPTH + 4]} y0={0} y1={6} color="#4a4f57" roughness={0.5} />
        {[0, 1, 2].map((i) => (
          <Slab
            key={i}
            size={[PIXEL - 3, DEPTH - 2]}
            y0={6}
            y1={7}
            x={-W / 2 + PIXEL / 2 + i * PIXEL}
            color="#c9ccd2"
            metalness={0.9}
            roughness={0.25}
          />
        ))}
        <Anchor name="ep-electrode" position={[-W / 2 + PIXEL / 2, 7, DEPTH / 2]} />
      </Explode>

      <Instances geometry={ball} items={whites} color="#f4f4ef" roughness={0.45} />
      <Instances geometry={ball} items={blacks} color="#151515" roughness={0.35} />
      <Instances
        geometry={shell}
        items={CAPSULES.map((at) => ({ at }))}
        color="#cfe3f0"
        roughness={0.05}
        opacity={0.22}
      />
      <Slab
        size={[W + 4, DEPTH + 4]}
        y0={8}
        y1={25}
        color="#e8f0f4"
        opacity={0.08}
        roughness={0.1}
      />
      <Anchor name="ep-capsule" position={[CAPSULES[0]![0], CAPSULE_Y + R, CAPSULES[0]![2]]} />
      <Anchor
        name="ep-white"
        position={[CAPSULES[1]![0], CAPSULE_Y + R * 0.4, CAPSULES[1]![2] + R]}
      />
      <Anchor
        name="ep-black"
        position={[CAPSULES[4]![0], CAPSULE_Y + R * 0.4, CAPSULES[4]![2] + R]}
      />

      <Explode offset={[0, 20, 0]}>
        <Slab
          size={[W + 4, DEPTH + 4]}
          y0={25.5}
          y1={26.2}
          color="#b8d4e6"
          opacity={0.18}
          roughness={0.1}
        />
        <Slab
          size={[W + 4, DEPTH + 4]}
          y0={26.2}
          y1={30}
          color="#eef3f5"
          opacity={0.1}
          roughness={0.04}
        />
        <Anchor name="ep-front" position={[-W / 2, 28, -DEPTH / 4]} />
      </Explode>
    </group>
  );
}
