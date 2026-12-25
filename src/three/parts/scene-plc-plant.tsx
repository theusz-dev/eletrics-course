/**
 * Didactic scene of the workshop of lesson 19.10: the control panel (PLC,
 * contactor and pilot light) next to the plant it drives, a water tank with
 * its pump or a box conveyor. A scaled-down bench model, not to real size.
 */
import { emission } from '../fx/glow';
import { Material } from '../materials/Material';
import type { PartAnnotation, PartMeta, Vec3 } from '../types';
import Contactor from './contactor';
import Plc from './plc';

export interface ScenePlcPlantProps {
  process?: 'caixa' | 'esteira' | string;
  /** Water in the tank, 0 to 100 %. */
  level?: number;
  /** Contactor pulled in. */
  contactor?: boolean;
  /** Motor shaft turning. */
  turning?: boolean;
  /** Shaft angle in degrees. */
  angle?: number;
  /** Belt travel in millimetres of the simulation. */
  travel?: number;
  /** Sensor bits of the PLC, as in the `plc` part. */
  inputs?: number;
  outputs?: number;
  running?: boolean;
  /** Fault pilot light (tank) or batch ready (conveyor). */
  lamp?: boolean;
}

const resolve = (props: ScenePlcPlantProps) =>
  ({ ...meta.defaults, ...props }) as Required<ScenePlcPlantProps>;

const percent = (v: unknown) => Math.min(100, Math.max(0, Number(v) || 0));

export const meta: PartMeta = {
  id: 'scene-plc-plant',
  label: 'Painel com CLP e máquina',
  category: 'cenas',
  summary:
    'Maquete de um painel com CLP e contator ao lado da máquina comandada: caixa d’água com bomba ou esteira de caixas.',
  defaults: {
    process: 'caixa',
    level: 55,
    contactor: false,
    turning: false,
    angle: 0,
    travel: 200,
    inputs: 13,
    outputs: 0,
    running: true,
    lamp: false,
  },
  controls: {
    process: {
      kind: 'select',
      label: 'Máquina',
      options: [
        { value: 'caixa', label: 'Caixa d’água' },
        { value: 'esteira', label: 'Esteira' },
      ],
    },
    level: { kind: 'number', label: 'Nível da caixa', min: 0, max: 100, step: 1, unit: '%' },
    contactor: { kind: 'toggle', label: 'Contator atracado' },
    lamp: { kind: 'toggle', label: 'Sinaleiro' },
  },
  annotations: (props) => {
    const caixa = props.process !== 'esteira';
    const notes: PartAnnotation[] = [
      { at: [-230, 215, 40], text: 'CLP: lê as entradas e decide as saídas' },
      { at: [-170, 110, 50], text: 'Contator: liga a força do motor' },
      { at: [-270, 112, 40], text: caixa ? 'H1: sinaleiro de falha' : 'H1: lote pronto' },
      ...(caixa
        ? [
            { at: [160, 260, 60] as Vec3, text: 'Boia de nível alto' },
            { at: [160, 140, 60] as Vec3, text: 'Boia de nível baixo' },
            { at: [30, 70, 60] as Vec3, text: 'Bomba com o motor' },
            { at: [0, 20, 90] as Vec3, text: 'Cisterna' },
          ]
        : [
            { at: [70, 185, 0] as Vec3, text: 'Sensor óptico de caixa' },
            { at: [250, 80, 70] as Vec3, text: 'Motor da esteira' },
            { at: [-40, 105, 40] as Vec3, text: 'Correia transportadora' },
          ]),
    ];
    return notes;
  },
  describe: (props) => {
    const p = resolve(props);
    const motor = p.turning ? 'girando' : 'parado';
    const panel = `Contator ${p.contactor ? 'atracado' : 'em repouso'}, motor ${motor}, sinaleiro ${p.lamp ? 'aceso' : 'apagado'}.`;
    return p.process === 'esteira'
      ? `Painel com CLP ao lado de uma esteira de caixas com sensor óptico. ${panel}`
      : `Painel com CLP ao lado de uma cisterna, uma bomba e uma caixa d’água com ${Math.round(percent(p.level))} % de água e duas boias. ${panel}`;
  },
  view: [0.12, 0.28, 1],
  stage: { environment: 'interno', environmentIntensity: 0.7, surface: false, margin: 0.95 },
};

function Box({
  size,
  at,
  color,
  opacity = 1,
  glow = 0,
}: {
  size: Vec3;
  at: Vec3;
  color: string;
  opacity?: number;
  glow?: number;
}) {
  return (
    <mesh position={at} userData={opacity < 1 ? { noShadow: true } : undefined}>
      <boxGeometry args={size} />
      <Material
        color={color}
        roughness={0.55}
        transparent={opacity < 1}
        opacity={opacity}
        depthWrite={opacity >= 1}
        {...emission(color, glow)}
      />
    </mesh>
  );
}

/** Motor with a finned body along X and a fan that shows the rotation. */
function Motor({ at, angle }: { at: Vec3; angle: number }) {
  return (
    <group position={at}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[32, 32, 80, 28]} />
        <Material preset="pbtBlue" />
      </mesh>
      <group position={[48, 0, 0]} rotation={[(angle * Math.PI) / 180, 0, 0]}>
        <Box size={[8, 56, 10]} at={[0, 0, 0]} color="#e8e6df" />
        <Box size={[8, 10, 56]} at={[0, 0, 0]} color="#e8e6df" />
      </group>
      <Box size={[70, 12, 60]} at={[0, -36, 0]} color="#3a3e44" />
    </group>
  );
}

function Panel({ p }: { p: Required<ScenePlcPlantProps> }) {
  return (
    <group position={[-220, 0, 0]}>
      <Box size={[220, 270, 14]} at={[0, 150, -40]} color="#c9ccd0" />
      <Box size={[200, 9, 8]} at={[0, 185, -30]} color="#9aa0a6" />
      <group position={[-12, 138, -4]}>
        <Plc running={p.running} inputs={p.inputs} outputs={p.outputs} />
      </group>
      <group position={[50, 45, 10]}>
        <Contactor energized={p.contactor} shellOnly />
      </group>
      <mesh position={[-55, 90, -20]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[18, 20, 24, 28]} />
        <Material
          color={p.lamp ? '#ffb22e' : '#6e5a33'}
          roughness={0.3}
          {...emission('#ffb22e', p.lamp ? 0.9 : 0)}
        />
      </mesh>
      <Box size={[230, 14, 110]} at={[0, 7, -10]} color="#8a8f96" />
    </group>
  );
}

function Tank({ p }: { p: Required<ScenePlcPlantProps> }) {
  const level = percent(p.level);
  const base = 120;
  const height = 190;
  const water = (height * level) / 100;
  const float = (at: number, wet: boolean) => (
    <group position={[75, base + (height * at) / 100, 62]}>
      <Box size={[34, 6, 6]} at={[-14, 0, 0]} color="#3a3e44" />
      <mesh>
        <sphereGeometry args={[11, 20, 14]} />
        <Material
          color={wet ? '#3ddc6a' : '#c4231c'}
          roughness={0.4}
          {...emission('#3ddc6a', wet ? 0.4 : 0)}
        />
      </mesh>
    </group>
  );
  return (
    <group>
      {/* Cistern. */}
      <Box size={[150, 60, 130]} at={[0, 30, 0]} color="#7b8087" opacity={0.35} />
      <Box size={[140, 34, 120]} at={[0, 18, 0]} color="#2b7fd4" opacity={0.7} />
      {/* Stand and tank. */}
      {[-60, 60].flatMap((dx) =>
        [-50, 50].map((z) => (
          <Box
            key={`${dx}|${z}`}
            size={[10, base, 10]}
            at={[160 + dx, base / 2, z]}
            color="#5d636b"
          />
        )),
      )}
      <Box size={[150, 8, 130]} at={[160, base - 4, 0]} color="#5d636b" />
      {water > 0 && (
        <Box
          size={[134, water, 114]}
          at={[160, base + water / 2, 0]}
          color="#2b7fd4"
          opacity={0.75}
        />
      )}
      <Box
        size={[140, height + 6, 120]}
        at={[160, base + height / 2, 0]}
        color="#cfe0ee"
        opacity={0.18}
      />
      <group position={[160, 0, 0]}>
        <group position={[-75, 0, 0]}>
          {float(30, level >= 30)}
          {float(90, level >= 90)}
        </group>
      </group>
      {/* Pump and pipe up to the tank. */}
      <Motor at={[30, 82, 0]} angle={p.angle} />
      <Box size={[14, 30, 14]} at={[-25, 70, 0]} color="#d8d5cc" />
      <Box size={[40, 40, 40]} at={[-25, 82, 0]} color="#3a3e44" />
      <Box size={[14, 250, 14]} at={[-25, 225, 0]} color="#d8d5cc" />
      <Box size={[130, 14, 14]} at={[33, 345, 0]} color="#d8d5cc" />
      <Box size={[14, 30, 14]} at={[98, 330, 0]} color="#d8d5cc" />
      {p.turning && level < 100 && (
        <Box size={[7, 190, 7]} at={[98, 220, 0]} color="#2b7fd4" opacity={0.6} />
      )}
    </group>
  );
}

function Conveyor({ p }: { p: Required<ScenePlcPlantProps> }) {
  // One box every 300 mm of simulated travel, drawn at half scale: a box sits
  // under the sensor while the travel is 180 to 240 mm into its pitch.
  const travel = Math.max(0, Number(p.travel) || 0);
  const first = ((((travel % 300) * 0.5 - 105) % 150) + 150) % 150;
  const boxes = [0, 1, 2].map((i) => first + i * 150 - 140);
  const seen = Math.floor(Math.max(0, Number(p.inputs) || 0) / 8) % 2 === 1;
  return (
    <group position={[60, 0, 0]}>
      <Box size={[400, 18, 110]} at={[40, 92, 0]} color="#26282c" />
      {boxes.map((x, i) => (
        <Box key={i} size={[56, 56, 70]} at={[x, 129, 0]} color="#c08a4e" />
      ))}
      {[-150, 230].map((x) => (
        <mesh key={x} position={[x, 92, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[14, 14, 124, 24]} />
          <Material preset="zinc" />
        </mesh>
      ))}
      {[-130, 200].flatMap((x) =>
        [-52, 52].map((z) => (
          <Box key={`${x}|${z}`} size={[10, 84, 10]} at={[x, 42, z]} color="#5d636b" />
        )),
      )}
      {/* Optical sensor over the middle of the belt. */}
      <Box size={[10, 90, 10]} at={[10, 135, -66]} color="#5d636b" />
      <Box size={[30, 20, 80]} at={[10, 184, -30]} color="#f0b519" />
      <Box size={[8, 6, 8]} at={[10, 197, 0]} color="#ff4a3d" glow={seen ? 1 : 0} />
      <group position={[190, 0, 82]}>
        <Motor at={[0, 62, 0]} angle={p.angle} />
      </group>
    </group>
  );
}

export default function ScenePlcPlant(props: ScenePlcPlantProps) {
  const p = resolve(props);
  return (
    <group>
      <Box size={[800, 10, 260]} at={[20, -5, 0]} color="#b9bdc2" />
      <Panel p={p} />
      {p.process === 'esteira' ? <Conveyor p={p} /> : <Tank p={p} />}
    </group>
  );
}
