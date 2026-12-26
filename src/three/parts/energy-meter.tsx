/**
 * Electronic energy meter of a house, in real size: the kind installed in
 * the entrance box (padrão de entrada) by Brazilian distributors. Grey base,
 * clear cover, a liquid crystal display with the energy in kWh, the red LED
 * that blinks once per fraction of a kWh (the meter constant), and the
 * terminal cover at the bottom with the distributor's seal. Typical size
 * (about 13 × 20 cm); no maker's model or logo.
 */
import { formatNumber } from '../core/format';
import { Anchor } from '../core/view';
import { Material } from '../materials/Material';
import { FONT_MONO, FONT_SANS, fitText, useCanvasTexture } from '../materials/textures';
import { Wire } from '../shapes/Wire';
import type { PartMeta, PartProps } from '../types';

export interface EnergyMeterProps {
  /** Energy on the display (kWh). */
  kwh?: number;
  /** Phases: 1 (single phase) or 3. */
  phases?: number;
}

/** Line and load cables: phase in and out, neutral in and out, and so on. */
const CABLE_COLORS = [
  '#1d1f22',
  '#1d1f22',
  '#2f62b5',
  '#2f62b5',
  '#c4231c',
  '#c4231c',
  '#e9e9e4',
  '#e9e9e4',
];
const W = 130;
const H = 200;
const D = 70;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    kwh: Math.max(0, Math.min(999_999, Math.round(Number(p.kwh) || 0))),
    phases: Number(p.phases) === 3 ? 3 : 1,
  };
};

export const meta: PartMeta = {
  id: 'energy-meter',
  label: 'Medidor de energia eletrônico',
  category: 'instrumentos',
  summary:
    'Medidor eletrônico de energia de uma casa, com o mostrador em kWh, o LED de pulsos e a tampa dos bornes lacrada.',
  defaults: { kwh: 12545, phases: 1 },
  controls: {
    kwh: { kind: 'number', label: 'Leitura', min: 0, max: 999999, step: 1, unit: 'kWh' },
    phases: {
      kind: 'select',
      label: 'Ligação',
      options: [
        { value: 1, label: 'Monofásica' },
        { value: 3, label: 'Trifásica' },
      ],
    },
  },
  annotations: [
    { at: [0, 0, 0], anchor: 'em-lcd', text: 'Mostrador: energia acumulada em kWh' },
    { at: [0, 0, 0], anchor: 'em-led', text: 'LED de pulsos: pisca mais rápido com mais carga' },
    { at: [0, 0, 0], anchor: 'em-seal', text: 'Lacre da distribuidora' },
    { at: [0, 0, 0], anchor: 'em-wires', text: 'Entrada da rede e saída para a casa' },
  ],
  describe: (props) => {
    const p = resolve(props);
    return `Medidor eletrônico de energia ${p.phases === 3 ? 'trifásico' : 'monofásico'}, de uns 13 por 20 cm, com tampa transparente. O mostrador marca ${formatNumber(p.kwh, 6)} kWh. Ao lado, um LED vermelho pisca a cada fração de kWh, e embaixo fica a tampa dos bornes com o lacre da distribuidora.`;
  },
  view: [0.25, 0.2, 1],
  ground: 'nenhum',
  stage: { environment: 'interno', background: '#d9d4ca' },
};

export default function EnergyMeter(props: EnergyMeterProps) {
  const p = resolve(props as PartProps);
  const value = String(p.kwh).padStart(6, '0');
  const face = useCanvasTexture(
    (ctx, w, h) => {
      ctx.fillStyle = '#e9ebe8';
      ctx.fillRect(0, 0, w, h);
      // Display window.
      ctx.fillStyle = '#9fae8e';
      ctx.fillRect(w * 0.1, h * 0.14, w * 0.8, h * 0.17);
      ctx.fillStyle = '#1e2618';
      fitText(ctx, value, w * 0.47, h * 0.225, w * 0.62, h * 0.12, {
        weight: 600,
        family: FONT_MONO,
      });
      fitText(ctx, 'kWh', w * 0.83, h * 0.255, w * 0.1, h * 0.04, { weight: 700 });
      ctx.fillStyle = '#26292c';
      fitText(ctx, 'MEDIDOR DE ENERGIA ELÉTRICA', w / 2, h * 0.05, w * 0.85, h * 0.035, {
        weight: 700,
        family: FONT_SANS,
      });
      const lines =
        p.phases === 3
          ? ['3 × 127/220 V   60 Hz', '15(120) A', '1 000 imp/kWh', 'Classe B']
          : ['127 V   60 Hz', '15(100) A', '1 000 imp/kWh', 'Classe B'];
      lines.forEach((l, i) =>
        fitText(ctx, l, w * 0.32, h * (0.42 + i * 0.055), w * 0.5, h * 0.035, {
          weight: 500,
          align: 'center',
        }),
      );
      // Serial number placeholder and the pulse LED label.
      fitText(ctx, 'Nº 000000000', w * 0.32, h * 0.68, w * 0.5, h * 0.035, { weight: 500 });
      fitText(ctx, 'kWh', w * 0.8, h * 0.5, w * 0.2, h * 0.03, { weight: 600 });
      ctx.strokeStyle = '#6b7075';
      ctx.lineWidth = 3;
      ctx.strokeRect(w * 0.05, h * 0.36, w * 0.9, h * 0.38);
    },
    `meter|${value}|${p.phases}`,
    { width: 512, height: 800 },
  );

  return (
    <group>
      {/* Base. */}
      <mesh position={[0, H / 2, -D / 2 + 8]}>
        <boxGeometry args={[W + 8, H + 10, 16]} />
        <Material preset="absGray" color="#5d6267" />
      </mesh>
      {/* Body with the face. */}
      <mesh position={[0, H * 0.6, 0]}>
        <boxGeometry args={[W - 6, H * 0.78, D - 16]} />
        <Material preset="absWhite" color="#d8dbd8" />
      </mesh>
      <mesh position={[0, H * 0.6, D / 2 - 7.9]}>
        <planeGeometry args={[W - 10, H * 0.76]} />
        <Material color="#ffffff" map={face} roughness={0.6} />
      </mesh>
      <Anchor name="em-lcd" position={[-10, H * 0.9, D / 2 - 6]} />
      {/* Pulse LED. */}
      <mesh position={[W * 0.3, H * 0.52, D / 2 - 7.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[2.2, 2.2, 1.5, 16]} />
        <Material color="#ff3b2f" emissive="#ff2a1a" emissiveIntensity={3} />
      </mesh>
      <Anchor name="em-led" position={[W * 0.3, H * 0.52, D / 2 - 6]} />
      {/* Clear cover. */}
      <mesh position={[0, H * 0.6, 2]}>
        <boxGeometry args={[W, H * 0.8, D - 8]} />
        <Material preset="polycarbonate" />
      </mesh>
      {/* Terminal cover with the seal. */}
      <mesh position={[0, H * 0.12, 0]}>
        <boxGeometry args={[W - 4, H * 0.2, D - 14]} />
        <Material preset="absGray" color="#6a7075" />
      </mesh>
      <Wire
        points={[
          [-W * 0.42, H * 0.08, D / 2 - 7],
          [-W * 0.42, H * 0.04, D / 2 - 2],
          [-W * 0.38, H * 0.04, D / 2 + 1],
        ]}
        radius={0.4}
        material={{ preset: 'steel' }}
      />
      <mesh position={[-W * 0.36, H * 0.04, D / 2 + 1]}>
        <boxGeometry args={[6, 5, 3]} />
        <Material color="#c4231c" />
      </mesh>
      <Anchor name="em-seal" position={[-W * 0.36, H * 0.04, D / 2 + 3]} />
      {/* Cables entering and leaving at the bottom. */}
      {CABLE_COLORS.slice(0, p.phases === 3 ? 8 : 4).map((color, i, all) => {
        const x = (i - (all.length - 1) / 2) * 12;
        return (
          <Wire
            key={i}
            points={[
              [x, H * 0.04, 0],
              [x, -30, 0],
              [x * 1.2, -70, 10],
            ]}
            radius={3}
            smooth
            material={{ preset: 'pvc', color }}
          />
        );
      })}
      <Anchor name="em-wires" position={[30, -40, 10]} />
    </group>
  );
}
