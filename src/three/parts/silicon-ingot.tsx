/**
 * A monocrystalline silicon ingot grown by the Czochralski method (lesson
 * 35.3), lying on the bench: the seed and the thin neck at one end, the
 * shoulder that widens to the full diameter, the long body and the tail
 * cone. A real 300 mm ingot is up to about 2 m long and weighs a few hundred
 * kilograms; `length` sets the body (mm). The body shows the faint
 * longitudinal ridges a <100> crystal grows with. One wafer sliced off the
 * end can be shown next to it.
 */
import { axialLathe } from '../shapes/geometry';
import { formatNumber } from '../core/format';
import { Anchor } from '../core/view';
import { Material } from '../materials/Material';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';

export interface SiliconIngotProps {
  /** Diameter (mm). */
  diameter?: number;
  /** Length of the cylindrical body (mm). */
  length?: number;
  /** Show a wafer cut from the end. */
  slice?: boolean;
}

/** Density of silicon (g/cm³). */
const DENSITY = 2.33;

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    diameter: Math.min(Math.max(Number(p.diameter) || 300, 100), 300),
    length: Math.min(Math.max(Number(p.length) || 1000, 200), 2000),
    slice: p.slice !== false,
  };
};

/** Mass of the cylindrical body (kg). */
export const ingotMass = (diameter: number, length: number) =>
  (Math.PI * (diameter / 20) ** 2 * (length / 10) * DENSITY) / 1000;

export const meta: PartMeta = {
  id: 'silicon-ingot',
  label: 'Lingote de silício monocristalino',
  category: 'semicondutores',
  summary:
    'Lingote de silício crescido pelo método Czochralski: a semente, o pescoço fino, o ombro, o corpo cilíndrico e a cauda. Um cristal só, sem nenhuma emenda, de onde saem os wafers.',
  defaults: { diameter: 300, length: 1000, slice: true },
  controls: {
    diameter: { kind: 'number', label: 'Diâmetro', min: 100, max: 300, step: 50, unit: 'mm' },
    length: {
      kind: 'number',
      label: 'Comprimento do corpo',
      min: 200,
      max: 2000,
      step: 100,
      unit: 'mm',
    },
    slice: { kind: 'toggle', label: 'Mostrar um wafer cortado' },
  },
  annotations: [
    { at: [0, 0, 0], anchor: 'ing-seed', text: 'Semente e pescoço: onde o cristal começou' },
    { at: [0, 0, 0], anchor: 'ing-body', text: 'Corpo: um cristal só, com os átomos alinhados' },
    { at: [0, 0, 0], anchor: 'ing-tail', text: 'Cauda: o fim do crescimento' },
    { at: [0, 0, 0], anchor: 'ing-wafer', text: 'Wafer de menos de 1 mm cortado da ponta' },
  ],
  describe: (props) => {
    const p = read(props);
    return `Lingote de silício monocristalino de ${p.diameter} mm de diâmetro com o corpo de ${formatNumber(p.length / 1000, 2)} m. Só o corpo pesa cerca de ${formatNumber(Math.round(ingotMass(p.diameter, p.length)), 3)} kg.`;
  },
  view: [0.35, 0.45, 1],
  stage: { margin: 1.05 },
};

export default function SiliconIngot(props: SiliconIngotProps) {
  const p = read(props as PartProps);
  const r = p.diameter / 2;
  const L = p.length;
  const geometry = useDisposable(() => {
    const shoulder = r * 0.9;
    const tail = r * 1.1;
    const prof: [number, number][] = [[0, -60]];
    prof.push([6, -60], [6, -10], [4, 0]); // seed and neck
    for (let k = 1; k <= 10; k++) {
      const t = k / 10;
      prof.push([r * Math.sin((t * Math.PI) / 2), t * shoulder]);
    }
    prof.push([r, shoulder + L]);
    for (let k = 1; k <= 10; k++) {
      const t = k / 10;
      prof.push([r * Math.cos((t * Math.PI) / 2) ** 0.7, shoulder + L + t * tail]);
    }
    prof.push([0, shoulder + L + tail]);
    const g = axialLathe(prof, 96);
    g.rotateZ(-Math.PI / 2);
    g.translate(-(shoulder + L + tail - 60) / 2, r, 0);
    return g;
  }, [r, L]);
  const total = r * 0.9 + L + r * 1.1;
  const x0 = -(total - 60) / 2;
  return (
    <group>
      <mesh geometry={geometry}>
        <Material color="#7a7e86" metalness={0.85} roughness={0.28} />
      </mesh>
      {p.slice && (
        <group position={[x0 + total * 0.55, 0.4, 2 * r + 40]}>
          <mesh>
            <cylinderGeometry args={[r, r, 0.775, 96]} />
            <Material color="#8d929a" metalness={0.9} roughness={0.06} />
          </mesh>
        </group>
      )}
      <AnchorAt name="ing-seed" x={x0 - 30} y={r + 6} />
      <AnchorAt name="ing-body" x={x0 + r * 0.9 + L / 2} y={2 * r} />
      <AnchorAt name="ing-tail" x={x0 + total - r * 0.5} y={r * 1.4} />
      {p.slice && <AnchorAt name="ing-wafer" x={x0 + total * 0.55} y={1} z={2 * r + 40} />}
    </group>
  );
}

function AnchorAt({ name, x, y, z = 0 }: { name: string; x: number; y: number; z?: number }) {
  return <Anchor name={name} position={[x, y, z]} />;
}
