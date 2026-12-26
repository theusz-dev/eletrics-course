/**
 * A processed silicon wafer (lessons 35.3 and 35.9): a polished disc
 * 775 µm thick for 300 mm (725 µm for 200 mm, 675 µm for 150 mm, SEMI
 * standard sizes), with the orientation notch and a grid of identical dies
 * up to a 3 mm edge. The dies are painted on a texture with the usual
 * iridescent look of the metal layers under the light.
 */
import { CylinderGeometry, Shape, ExtrudeGeometry } from 'three';
import { formatNumber } from '../core/format';
import { Material } from '../materials/Material';
import { useCanvasTexture } from '../materials/textures';
import { useDisposable } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';

export interface SiliconWaferProps {
  /** Diameter (mm): 150, 200 or 300. */
  diameter?: number;
  /** Die side (mm). */
  die?: number;
  /** Draw the dies (false = bare polished wafer). */
  processed?: boolean;
}

const THICK: Record<number, number> = { 150: 0.675, 200: 0.725, 300: 0.775 };

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const d = [150, 200, 300].includes(Number(p.diameter)) ? Number(p.diameter) : 300;
  return {
    diameter: d,
    die: Math.min(Math.max(Number(p.die) || 10, 3), 30),
    processed: p.processed !== false,
  };
};

export const meta: PartMeta = {
  id: 'silicon-wafer',
  label: 'Wafer de silício',
  category: 'semicondutores',
  summary:
    'Disco de silício polido, de 150 mm a 300 mm, com o entalhe de orientação. Processado, tem centenas de chips iguais lado a lado.',
  defaults: { diameter: 300, die: 10, processed: true },
  controls: {
    diameter: {
      kind: 'select',
      label: 'Diâmetro',
      options: [
        { value: 150, label: '150 mm' },
        { value: 200, label: '200 mm' },
        { value: 300, label: '300 mm' },
      ],
    },
    die: { kind: 'number', label: 'Lado do chip', min: 3, max: 30, step: 1, unit: 'mm' },
    processed: { kind: 'toggle', label: 'Com os chips' },
  },
  annotations: [
    { at: [0, 1, 0], text: 'Chips iguais, todos feitos ao mesmo tempo' },
    { at: [0, 0.4, -149], text: 'Entalhe que marca a orientação do cristal' },
    { at: [-147, 0.4, 0], text: 'Borda: os chips incompletos são descartados' },
  ],
  describe: (props) => {
    const p = read(props);
    return `Wafer de silício de ${p.diameter} mm de diâmetro e ${formatNumber(THICK[p.diameter]! * 1000, 3)} µm de espessura.${p.processed ? ` Tem uma grade de chips de ${p.die} × ${p.die} mm, centenas deles lado a lado.` : ' Está polido, sem nenhum circuito ainda.'}`;
  },
  view: [0.2, 0.9, 0.75],
  stage: { margin: 1.05 },
};

export default function SiliconWafer(props: SiliconWaferProps) {
  const p = read(props as PartProps);
  const r = p.diameter / 2;
  const t = THICK[p.diameter]!;
  const body = useDisposable(() => {
    const s = new Shape();
    const notch = 1.5;
    const a0 = Math.PI / 2 + notch / r;
    s.absarc(0, 0, r, a0, Math.PI / 2 - notch / r + 2 * Math.PI, false);
    s.lineTo(0, r - 1.2);
    s.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
    const g = new ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 160 });
    g.rotateX(-Math.PI / 2);
    return g;
  }, [r, t]);
  const top = useDisposable(() => new CylinderGeometry(r - 0.3, r - 0.3, 0.02, 160), [r]);
  const map = useCanvasTexture(
    (ctx, w, h) => {
      const k = w / p.diameter;
      ctx.fillStyle = '#5b5f66';
      ctx.fillRect(0, 0, w, h);
      if (!p.processed) return;
      const lim = r - 3;
      for (let x = -r; x < r; x += p.die)
        for (let y = -r; y < r; y += p.die) {
          const corners = [
            [x, y],
            [x + p.die, y],
            [x, y + p.die],
            [x + p.die, y + p.die],
          ];
          if (!corners.every(([a, b]) => Math.hypot(a!, b!) <= lim)) continue;
          const px = (x + r) * k;
          const py = (y + r) * k;
          const s = p.die * k;
          const hue = 215 + 35 * Math.sin((x + y) / 60) + 12 * Math.cos(x / 31);
          const grad = ctx.createLinearGradient(px, py, px + s, py + s);
          grad.addColorStop(0, `hsl(${hue} 28% 44%)`);
          grad.addColorStop(1, `hsl(${hue + 25} 32% 36%)`);
          ctx.fillStyle = grad;
          ctx.fillRect(px + 0.6, py + 0.6, s - 1.2, s - 1.2);
          ctx.fillStyle = 'rgba(230,210,150,0.35)';
          ctx.fillRect(px + s * 0.15, py + s * 0.15, s * 0.3, s * 0.25);
          ctx.fillStyle = 'rgba(255,255,255,0.12)';
          ctx.fillRect(px + s * 0.55, py + s * 0.2, s * 0.3, s * 0.6);
        }
    },
    `${p.diameter}|${p.die}|${p.processed}`,
    { width: 1024, height: 1024 },
  );
  return (
    <group>
      <mesh geometry={body}>
        <Material color="#6c7077" metalness={0.6} roughness={0.12} />
      </mesh>
      <mesh geometry={top} position={[0, t + 0.01, 0]} rotation={[0, 0, 0]}>
        <Material color="#ffffff" map={map} metalness={0.55} roughness={0.15} />
      </mesh>
    </group>
  );
}
