/**
 * The gateway bench of lesson 47.7: the single-board computer and, on a half
 * breadboard, the status LED on line 17 (pin 11), the button on line 27
 * (pin 13) and an I2C temperature sensor on pins 3 and 5. A USB serial adapter
 * can sit on the console header, as in lesson 47.2.
 */
import { Anchor } from '../core/view';
import { emission, GLOW } from '../fx/glow';
import { Material } from '../materials/Material';
import { Wire } from '../shapes/Wire';
import type { PartAnnotation, PartMeta, PartProps, Vec3 } from '../types';
import { BOARD_TOP, BoardResistor, hole, railHole, RailJumper } from './_board-kit';
import { MODULE_SEAT, pinOffset, SensorModule } from './_breakouts';
import { Lead } from './_dupont';
import { RoundedBox, Tag } from './_lesson-scene-kit';
import Breadboard from './breadboard';
import Led from './led';
import LinuxBoard, { linuxPin, linuxUart } from './linux-board';
import TactileButton from './tactile-button';

export interface LinuxBenchProps {
  power?: boolean;
  /** ACT LED of the board. */
  activity?: boolean;
  /** Status LED on line 17. */
  led?: boolean;
  /** Button on line 27 held down. */
  button?: boolean;
  /** Breadboard with LED, button and sensor. */
  peripherals?: boolean;
  /** USB serial adapter on the console header. */
  console?: boolean;
  /** Characters arriving on the console. */
  traffic?: boolean;
  card?: boolean;
}

const BREAD_AT: Vec3 = [97, 0, -2];
const SER_AT: Vec3 = [-18, 0, 58];

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const at = (row: string, col: number) => add(hole(row, col), BREAD_AT);

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    power: p.power !== false,
    activity: p.activity === true,
    led: p.led === true && p.power !== false,
    button: p.button === true,
    peripherals: p.peripherals !== false,
    console: p.console === true,
    traffic: p.traffic === true,
    card: p.card !== false,
  };
};

export const meta: PartMeta = {
  id: 'linux-bench',
  label: 'Bancada do gateway com Linux',
  category: 'placas',
  summary:
    'A placa Linux ligada a um LED, um botão e um sensor de temperatura I2C numa protoboard, pelos pinos de GPIO.',
  defaults: {
    power: true,
    activity: true,
    led: true,
    button: false,
    peripherals: true,
    console: false,
    traffic: false,
    card: true,
  },
  controls: {
    led: { kind: 'toggle', label: 'LED da linha 17' },
    button: { kind: 'toggle', label: 'Botão da linha 27 apertado' },
    peripherals: { kind: 'toggle', label: 'Protoboard com os periféricos' },
    console: { kind: 'toggle', label: 'Adaptador do console serial' },
  },
  annotations: (props) => {
    const p = resolve(props);
    const n = (anchor: string, text: string): PartAnnotation => ({ at: [0, 0, 0], anchor, text });
    return [
      n('lb2-board', 'Placa Linux: kernel e aplicação rodam aqui'),
      ...(p.peripherals
        ? [
            n('lb2-led', 'LED na linha 17, com resistor de 330 Ω'),
            n('lb2-button', 'Botão na linha 27, que fecha para o GND'),
            n('lb2-sensor', 'Sensor de temperatura no barramento I2C 1'),
          ]
        : []),
      ...(p.console
        ? [n('lb2-serial', 'Adaptador USB-serial de 3,3 V no console: GND, TX e RX')]
        : []),
    ];
  },
  describe: (props) => {
    const p = resolve(props);
    return [
      `Placa Linux ${p.power ? 'ligada' : 'desligada'}.`,
      p.peripherals
        ? `Ao lado, uma protoboard com um LED ${p.led ? 'aceso' : 'apagado'}, um botão ${p.button ? 'apertado' : 'solto'} e um sensor de temperatura I2C, ligados aos pinos de GPIO.`
        : '',
      p.console ? 'Um adaptador USB-serial está ligado ao console da placa.' : '',
    ]
      .filter(Boolean)
      .join(' ');
  },
  view: [0.18, 0.95, 0.95],
  stage: { surface: 'tapete', margin: 0.98 },
};

const SENSOR = ['g', 3] as const;
const LED_COL = 15;
const BTN_COL = 23;

export default function LinuxBench(props: LinuxBenchProps) {
  const p = resolve(props as PartProps);
  return (
    <group>
      <LinuxBoard power={p.power} activity={p.activity} card={p.card} />
      <Anchor name="lb2-board" position={[-8.5, 8, 2]} />
      {p.peripherals && <Peripherals led={p.led} button={p.button} />}
      {p.console && <SerialAdapter traffic={p.traffic} />}
    </group>
  );
}

function Peripherals({ led, button }: { led: boolean; button: boolean }) {
  const o = pinOffset('sensor', 0);
  const s = at(...SENSOR);
  const anode = at('g', LED_COL);
  const b = [at('e', BTN_COL), at('f', BTN_COL + 2)] as const;
  const wires = [
    [linuxPin(1), add(railHole('top+', -24), BREAD_AT), '#c8302a'],
    [linuxPin(9), add(railHole('top-', -20), BREAD_AT), '#232326'],
    [linuxPin(5), at('i', SENSOR[1] + 2), '#f2c230'],
    [linuxPin(3), at('i', SENSOR[1] + 3), '#35bfd6'],
    [linuxPin(11), at('i', LED_COL - 4), '#46b964'],
    [linuxPin(13), at('j', BTN_COL), '#ee7a33'],
  ] as const;
  return (
    <group>
      <group position={BREAD_AT}>
        <Breadboard variant="meia" />
        <RailJumper row="j" column={SENSOR[1]} rail="top+" />
        <RailJumper row="j" column={SENSOR[1] + 1} rail="top-" />
        <RailJumper row="j" column={LED_COL + 1} rail="top-" />
        <RailJumper row="j" column={BTN_COL + 2} rail="top-" />
        <BoardResistor ohms={330} row="g" end={LED_COL} />
      </group>
      <group position={[s[0] - o[0], s[1] - MODULE_SEAT, s[2] - o[2]]}>
        <SensorModule />
        <Anchor name="lb2-sensor" position={[0, 9, -2.5]} />
      </group>
      {/* The anode is on the LED's +X side: half a turn puts it on the left. */}
      <group position={[anode[0] + 1.27, BOARD_TOP - 6, anode[2]]} rotation={[0, Math.PI, 0]}>
        <Led color="verde" brightness={led ? 1 : 0} leadLength={7} />
        <Anchor name="lb2-led" position={[0, 16, 0]} />
      </group>
      <group position={[(b[0][0] + b[1][0]) / 2, BOARD_TOP - 3.5, (b[0][2] + b[1][2]) / 2]}>
        <TactileButton size={6} pressed={button} capColor="vermelho" />
        <Anchor name="lb2-button" position={[0, 9, 0]} />
      </group>
      {wires.map(([from, to, color], i) => (
        <Lead key={color} from={from} to={to} color={color} lift={8 + i * 2.4} />
      ))}
    </group>
  );
}

/** The small USB to serial adapter, its three leads and the cable to the computer. */
function SerialAdapter({ traffic }: { traffic: boolean }) {
  const pin = (i: number): Vec3 => add(SER_AT, [-2.54 + i * 2.54, 3, -14]);
  return (
    <group>
      <group position={SER_AT}>
        <RoundedBox size={[19, 9, 44]} radius={1.8} position={[0, 4.5, 8]}>
          <Material preset="absDark" color="#1f3f78" />
        </RoundedBox>
        <Tag
          text="USB · SERIAL 3,3 V"
          width={34}
          height={6}
          position={[2, 9.05, 8]}
          rotation={[-Math.PI / 2, 0, Math.PI / 2]}
          color="#eef2f7"
        />
        <mesh position={[-6, 9.1, -4]}>
          <cylinderGeometry args={[1, 1, 0.5, 20]} />
          <Material
            color={traffic ? '#ffd9a0' : '#5b4a33'}
            roughness={0.3}
            {...emission('#ffb028', traffic ? 1 : 0, GLOW)}
          />
        </mesh>
        <Anchor name="lb2-serial" position={[0, 10, 12]} />
      </group>
      {['#232326', '#46b964', '#f2c230'].map((color, i) => (
        <Lead key={color} from={pin(i)} to={linuxUart(i)} color={color} lift={6 + i * 1.5} />
      ))}
      <Wire
        points={[
          add(SER_AT, [0, 4.5, 30]),
          add(SER_AT, [0, 4.5, 38]),
          add(SER_AT, [18, 2.2, 52]),
          add(SER_AT, [52, 3.2, 53]),
          add(SER_AT, [66, 4, 52]),
        ]}
        radius={1.9}
        smooth
        material={{ preset: 'pvc', color: '#26282c' }}
      />
      {/* USB-A plug, waiting for the computer. */}
      <group position={add(SER_AT, [74, 4, 51.4])} rotation={[0, 0.07, 0]}>
        <RoundedBox size={[22, 7.5, 15]} radius={2}>
          <Material preset="absDark" color="#26282c" />
        </RoundedBox>
        <mesh position={[16.5, 0, 0]}>
          <boxGeometry args={[12, 4.5, 12]} />
          <Material color="#c3c7cb" metalness={0.86} roughness={0.34} grain={0} />
        </mesh>
      </group>
    </group>
  );
}
