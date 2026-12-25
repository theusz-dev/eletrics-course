/**
 * A wall-mounted grid-tie inverter of about 3 kW (typical size 350 × 420 ×
 * 150 mm): DC inputs with MC4 connectors and the DC switch underneath, AC
 * output to the panel board, a display and, inside, the two power stages:
 * the MPPT boost converter and the H bridge with its output filter.
 */
import { formatNumber } from '../core/format';
import { Anchor, Explode } from '../core/view';
import { Material } from '../materials/Material';
import type { PartMeta } from '../types';
import { RoundedBox } from './_lesson-scene-kit';
import { Cable, Label, Lamp } from './_pv-equipment';

export interface SolarInverterProps {
  /** Power delivered to the house (W). 0 = waiting. */
  watts?: number;
  /** Utility grid present. */
  grid?: boolean;
}

export const meta: PartMeta = {
  id: 'solar-inverter',
  label: 'Inversor solar ligado à rede',
  category: 'energia',
  summary:
    'Inversor de parede: recebe a corrente contínua das strings, procura o ponto de máxima potência e entrega corrente alternada em sincronia com a rede.',
  defaults: { watts: 2400, grid: true },
  controls: {
    watts: { kind: 'number', label: 'Potência entregue', min: 0, max: 3000, step: 100, unit: 'W' },
    grid: { kind: 'toggle', label: 'Rede da rua presente' },
  },
  annotations: (p) => [
    {
      at: [0, 300, 85],
      text: p.grid ? 'Display: potência e energia do dia' : 'Sem rede: o inversor desliga',
      exploded: false,
    },
    { at: [-90, 0, 40], text: 'Entradas CC (conectores de engate) e chave CC' },
    { at: [110, 0, 40], text: 'Saída CA para o quadro, com disjuntor próprio' },
    {
      at: [0, 0, 0],
      anchor: 'mppt',
      text: 'Conversor MPPT: indutor e transistores',
      exploded: true,
    },
    { at: [0, 0, 0], anchor: 'capacitores', text: 'Capacitores do barramento CC', exploded: true },
    { at: [0, 0, 0], anchor: 'ponte', text: 'Ponte H: monta a senoide por PWM', exploded: true },
    {
      at: [0, 0, 0],
      anchor: 'filtro',
      text: 'Filtro de saída e relés de desconexão',
      exploded: true,
    },
    { at: [170, 210, -40], text: 'Aletas de alumínio: tiram o calor das perdas' },
  ],
  explode: true,
  describe: (p) =>
    p.grid
      ? `Inversor solar de parede entregando ${formatNumber(Number(p.watts))} W à casa, ligado à rede.`
      : 'Inversor solar de parede sem a rede da rua: desligado por segurança, sem entregar potência.',
  view: [0.55, 0.3, 1],
};

export default function SolarInverter(props: SolarInverterProps) {
  const p = { ...meta.defaults, ...props } as Required<SolarInverterProps>;
  const running = p.grid && p.watts > 0;

  return (
    <group>
      {/* Back: heatsink with fins. */}
      <RoundedBox size={[350, 420, 30]} radius={4} position={[0, 240, -50]}>
        <Material preset="aluminum" roughness={0.4} />
      </RoundedBox>
      {Array.from({ length: 17 }, (_, i) => (
        <mesh key={i} position={[-160 + i * 20, 240, -78]}>
          <boxGeometry args={[4, 380, 26]} />
          <Material preset="aluminum" roughness={0.45} />
        </mesh>
      ))}

      {/* Power board. */}
      <mesh position={[0, 240, -32]}>
        <boxGeometry args={[320, 390, 3]} />
        <Material preset="epoxyBlack" color="#1f5c3a" />
      </mesh>
      <Explode offset={[0, 0, 40]}>
        {/* MPPT inductor and switches. */}
        <mesh position={[-90, 150, -5]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[34, 16, 20, 48]} />
          <Material preset="magnetWire" />
        </mesh>
        {[-130, -100, -70].map((x) => (
          <mesh key={x} position={[x, 215, -20]}>
            <boxGeometry args={[16, 22, 8]} />
            <Material preset="epoxyBlack" />
          </mesh>
        ))}
        <Anchor name="mppt" position={[-90, 150, 25]} />
        {/* DC bus capacitors. */}
        {[0, 1, 2, 3].map((i) => (
          <group key={i} position={[-45 + i * 40, 290, -5]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh>
              <cylinderGeometry args={[17, 17, 48, 32]} />
              <Material preset="pvc" color="#20262d" />
            </mesh>
            <mesh position={[0, 24.5, 0]}>
              <cylinderGeometry args={[15, 15, 1.2, 32]} />
              <Material preset="aluminum" />
            </mesh>
          </group>
        ))}
        <Anchor name="capacitores" position={[15, 290, 22]} />
        {/* H bridge. */}
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[30 + (i % 2) * 34, 170 + Math.floor(i / 2) * 40, -18]}>
            <boxGeometry args={[18, 28, 10]} />
            <Material preset="epoxyBlack" />
          </mesh>
        ))}
        <Anchor name="ponte" position={[47, 210, -10]} />
        {/* Output filter and grid relays. */}
        <mesh position={[105, 105, -2]}>
          <boxGeometry args={[58, 46, 48]} />
          <Material preset="siliconSteel" />
        </mesh>
        {[20, 55].map((x) => (
          <mesh key={x} position={[x, 95, -14]}>
            <boxGeometry args={[28, 36, 24]} />
            <Material preset="pbtBlack" />
          </mesh>
        ))}
        <Anchor name="filtro" position={[105, 105, 24]} />
      </Explode>

      {/* Front cover with display and lamps. */}
      <Explode offset={[0, 0, 260]}>
        <RoundedBox size={[350, 420, 90]} radius={18} position={[0, 240, 30]}>
          <Material preset="absWhite" />
        </RoundedBox>
        <Label
          lines={
            running
              ? [`${formatNumber(Number(p.watts))} W`, 'Gerando']
              : p.grid
                ? ['0 W', 'Aguardando sol']
                : ['SEM REDE', 'Desligado']
          }
          width={140}
          height={74}
          position={[0, 310, 75.4]}
          background={running ? '#10324a' : '#2b2f36'}
          color={running ? '#bfeaff' : '#ffb4a8'}
        />
        <Lamp position={[-30, 248, 75]} color="#27c46b" on={running} radius={5} />
        <Lamp position={[0, 248, 75]} color="#f2b200" on={p.grid && !running} radius={5} />
        <Lamp position={[30, 248, 75]} color="#e5484d" on={!p.grid} radius={5} />
        <Label
          lines={['INVERSOR 3 kW', 'CC máx. 600 V  •  CA 220 V 60 Hz']}
          width={200}
          height={44}
          position={[0, 130, 75.4]}
        />
      </Explode>

      {/* DC switch, connectors and cables underneath. */}
      <mesh position={[-130, 24, 30]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[20, 20, 16, 32]} />
        <Material preset="pbtBlack" />
      </mesh>
      <mesh position={[-130, 24, 40]}>
        <boxGeometry args={[10, 30, 10]} />
        <Material preset="pvc" color="#c4322b" />
      </mesh>
      {[-70, -40, -10].map((x, i) => (
        <group key={x}>
          <mesh position={[x, 22, 0]}>
            <cylinderGeometry args={[9, 9, 18, 24]} />
            <Material preset="pbtBlack" />
          </mesh>
          <Cable
            points={[
              [x, 14, 0],
              [x, -40, 0],
              [x - 110 - i * 4, -60, 0],
            ]}
            color={i === 1 ? '#1b1b1b' : '#b3261e'}
          />
        </group>
      ))}
      <mesh position={[110, 20, 0]}>
        <cylinderGeometry args={[17, 17, 22, 24]} />
        <Material preset="pbtBlack" />
      </mesh>
      <Cable
        points={[
          [110, 10, 0],
          [110, -50, 0],
          [220, -60, 0],
        ]}
        color="#33373d"
        radius={9}
      />
    </group>
  );
}
