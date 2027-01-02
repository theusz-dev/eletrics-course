/**
 * Small electric water heater opened as a teaching bench (module 53): a glass
 * tank with the immersion element, two strapped sensors, the independent
 * thermal cutoff, and the controller with its two relays. The water shows
 * what the firmware may not know: it simmers, boils and steams by its real
 * temperature, while the display shows what the sensor says.
 */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Color, DoubleSide, type Group, type InstancedMesh, Object3D } from 'three';
import { useNextFrame } from '../core/pace';
import { Anchor } from '../core/view';
import { emission, GlowSprite } from '../fx/glow';
import { Smoke } from '../fx/Smoke';
import { Material } from '../materials/Material';
import { useDisposable, Wire } from '../shapes/Wire';
import type { PartMeta, PartProps, Vec3 } from '../types';
import { Display, RoundedBox, Tag } from './_lesson-scene-kit';
import { box } from './_mcu-parts';
import { lathe, merge, seeded } from './_power-shared';

export type HeaterFault = 'nenhuma' | 'solto' | 'aberto' | 'rele';

export interface WaterHeaterProps {
  /** Real water temperature (°C). */
  temp?: number;
  /** What the display shows (°C); by default, the real temperature. */
  reading?: number;
  heating?: boolean;
  /** Safe state: relays open, red light on. */
  safe?: boolean;
  /** 1 to 3 sensors on the tank. */
  sensors?: number;
  cutoff?: boolean;
  fault?: HeaterFault;
}

const R = 62;
const TANK_Y = 34;
const TANK_H = 190;
const WATER = 158;
const FAULTS: readonly HeaterFault[] = ['nenhuma', 'solto', 'aberto', 'rele'];

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  const temp = Math.min(100, Math.max(5, Number(p.temp) || 25));
  return {
    temp,
    reading: props.reading === undefined ? temp : Number(p.reading),
    heating: p.heating === true,
    safe: p.safe === true,
    sensors: Math.min(3, Math.max(1, Math.round(Number(p.sensors) || 1))),
    cutoff: p.cutoff === true,
    fault: FAULTS.includes(p.fault as HeaterFault) ? (p.fault as HeaterFault) : 'nenhuma',
  };
};

const FAULT_TEXT: Record<HeaterFault, string> = {
  nenhuma: '',
  solto: 'O sensor A está descolado, pendurado no ar.',
  aberto: 'O fio do sensor A está rompido.',
  rele: 'O relé principal está com os contatos colados.',
};

export const meta: PartMeta = {
  id: 'water-heater',
  label: 'Aquecedor de água com duas proteções',
  category: 'cenas',
  summary:
    'Um aquecedor de bancada com o tanque de vidro: a água mostra a temperatura de verdade, e o visor mostra o que o sensor diz.',
  defaults: { temp: 60, heating: true, safe: false, sensors: 2, cutoff: true, fault: 'nenhuma' },
  controls: {
    temp: { kind: 'number', label: 'Temperatura da água', min: 20, max: 100, step: 5, unit: '°C' },
    heating: { kind: 'toggle', label: 'Resistência ligada' },
    safe: { kind: 'toggle', label: 'Estado seguro' },
    sensors: { kind: 'number', label: 'Sensores', min: 1, max: 3, step: 1 },
    cutoff: { kind: 'toggle', label: 'Limitador térmico' },
    fault: {
      kind: 'select',
      label: 'Falha',
      options: [
        { value: 'nenhuma', label: 'Nenhuma' },
        { value: 'solto', label: 'Sensor A descolado' },
        { value: 'aberto', label: 'Fio do sensor A rompido' },
        { value: 'rele', label: 'Relé principal colado' },
      ],
    },
  },
  annotations: (props) => {
    const p = resolve(props);
    const o: Vec3 = [0, 0, 0];
    return [
      { at: o, anchor: 'wh-element', text: 'Resistência de imersão' },
      { at: o, anchor: 'wh-a', text: 'Sensor A, usado no controle' },
      ...(p.sensors > 1 ? [{ at: o, anchor: 'wh-b', text: 'Sensor B, que confere o A' }] : []),
      ...(p.cutoff
        ? [{ at: o, anchor: 'wh-cutoff', text: 'Limitador térmico: não depende do firmware' }]
        : []),
      { at: o, anchor: 'wh-relays', text: 'Dois relés em série' },
    ];
  },
  describe: (props) => {
    const p = resolve(props);
    const water =
      p.temp >= 97
        ? 'A água ferve e solta vapor'
        : p.temp >= 80
          ? 'A água solta bolhas e vapor'
          : 'A água está parada';
    return `Tanque de vidro com uma resistência dentro. ${water}, a ${Math.round(p.temp)} °C. ${p.heating ? 'A resistência está ligada.' : 'A resistência está desligada.'} ${FAULT_TEXT[p.fault]} ${p.safe ? 'O controlador está em estado seguro, com a luz vermelha acesa.' : ''}`.trim();
  },
  view: [0.3, 0.42, 1],
  stage: { margin: 0.86 },
};

export default function WaterHeater(props: WaterHeaterProps) {
  const p = resolve(props as PartProps);
  return (
    <group>
      <Stand />
      <Tank temp={p.temp} />
      <Element on={p.heating} />
      <Bubbles temp={p.temp} heating={p.heating} />
      <Smoke
        position={[0, TANK_Y + WATER + 16, 0]}
        intensity={p.temp >= 97 ? 1.5 : p.temp >= 80 ? 0.5 : 0}
        radius={34}
        height={120}
        color="#dfe7ec"
      />
      <Sensors n={p.sensors} fault={p.fault} />
      {p.cutoff && <Cutoff />}
      <Controller {...p} />
      <Wiring cutoff={p.cutoff} />
    </group>
  );
}

const Steel = () => <Material preset="steel" color="#b4b8bc" roughness={0.32} />;

function Stand() {
  const base = useDisposable(
    () =>
      lathe(
        [
          [0, 0],
          [R + 14, 0],
          [R + 16, 3],
          [R + 16, 20],
          [R + 12, 27],
          [R + 5, 31],
          [0, 31],
        ],
        96,
      ),
    [],
  );
  const collar = useDisposable(
    () =>
      lathe(
        [
          [R - 4, 30],
          [R + 6, 30],
          [R + 6.5, 36],
          [R + 5, 42],
          [R + 1.2, 42],
          [R + 1.2, 34],
          [R - 4, 34],
        ],
        96,
      ),
    [],
  );
  return (
    <group>
      <mesh geometry={base}>
        <Material preset="absDark" color="#2b2e33" roughness={0.42} clearcoat={0.3} />
      </mesh>
      <mesh geometry={collar}>
        <Steel />
      </mesh>
    </group>
  );
}

const COLD = new Color('#5fb2da');
const HOT = new Color('#9fcbd8');

function Tank({ temp }: { temp: number }) {
  const glass = useDisposable(
    () =>
      lathe(
        [
          [R - 2.4, TANK_Y],
          [R, TANK_Y],
          [R, TANK_Y + TANK_H - 6],
          [R + 2.5, TANK_Y + TANK_H],
          [R + 0.6, TANK_Y + TANK_H + 1.4],
          [R - 2.4, TANK_Y + TANK_H - 5],
          [R - 2.4, TANK_Y],
        ],
        112,
      ),
    [],
  );
  const water = useDisposable(
    () =>
      lathe(
        [
          [0, TANK_Y + 0.5],
          [R - 2.8, TANK_Y + 0.5],
          [R - 2.8, TANK_Y + WATER + 1.6],
          [R - 4.6, TANK_Y + WATER],
          [0, TANK_Y + WATER],
        ],
        96,
      ),
    [],
  );
  const color = useMemo(
    () =>
      `#${COLD.clone()
        .lerp(HOT, Math.min(1, Math.max(0, (temp - 40) / 60)))
        .getHexString()}`,
    [temp],
  );
  return (
    <group>
      <mesh geometry={water} userData={{ noShadow: true }} renderOrder={1}>
        <Material
          color={color}
          roughness={0.06}
          transparent
          opacity={0.34}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
      <mesh geometry={glass} userData={{ noShadow: true }} renderOrder={3}>
        <Material
          color="#f4fbff"
          roughness={0.04}
          transparent
          opacity={0.2}
          depthWrite={false}
          side={DoubleSide}
          clearcoat={1}
          clearcoatRoughness={0.03}
        />
      </mesh>
      {/* Level marks printed on the glass. */}
      {[0.25, 0.5, 0.75, 1].map((k) => (
        <Tag
          key={k}
          text={`— ${k * 2} L`.replace('.', ',')}
          width={20}
          height={6}
          position={[-22, TANK_Y + WATER * k, Math.sqrt(R * R - 22 * 22) + 0.9]}
          rotation={[0, -0.36, 0]}
          color="#e9f1f4"
        />
      ))}
    </group>
  );
}

/** Immersion element: a coil of steel tube that glows a little under water. */
function Element({ on }: { on: boolean }) {
  const points = useMemo(() => {
    const list: Vec3[] = [[-30, TANK_Y - 2, 0]];
    const turns = 4;
    const n = turns * 20;
    for (let i = 0; i <= n; i++) {
      const a = Math.PI + (i / 20) * Math.PI * 2;
      list.push([Math.cos(a) * 30, TANK_Y + 16 + (i / n) * 52, Math.sin(a) * 30]);
    }
    list.push([-12, TANK_Y + 72, 0], [-8, TANK_Y + 60, 0], [-8, TANK_Y - 2, 0]);
    return list;
  }, []);
  return (
    <group>
      <Wire
        points={points}
        radius={3.1}
        smooth
        material={{
          preset: 'steel',
          color: on ? '#a8492c' : '#8d9094',
          roughness: 0.38,
          ...emission('#ff4a17', on ? 1 : 0, 0.75),
        }}
      />
      <GlowSprite
        color="#ff6a2a"
        intensity={on ? 0.55 : 0}
        size={130}
        position={[0, TANK_Y + 42, 0]}
      />
      <Anchor name="wh-element" position={[22, TANK_Y + 60, 24]} />
    </group>
  );
}

const BUBBLES = 150;

/** Bubbles: a few on the element at 60 °C, a rolling boil at 100 °C. */
function Bubbles({ temp, heating }: { temp: number; heating: boolean }) {
  const mesh = useRef<InstancedMesh>(null);
  const next = useNextFrame();
  const seeds = useMemo(() => {
    const r = seeded(53);
    return Array.from({ length: BUBBLES }, () => ({
      a: r() * 6.283,
      r: 8 + Math.sqrt(r()) * 44,
      v: 0.55 + r() * 0.8,
      f: r(),
      s: 0.5 + r() * 0.9,
    }));
  }, []);
  const dummy = useMemo(() => new Object3D(), []);
  const boil = Math.min(1, Math.max(0, (temp - 72) / 26));
  const count = Math.round((heating ? 10 : 0) + boil * (BUBBLES - 10));
  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    m.count = count;
    if (!count) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const b = seeds[i]!;
      const k = (t * b.v * (0.22 + boil * 0.5) + b.f) % 1;
      const wob = Math.sin(t * 5 + b.a * 7) * 2.4 * k;
      const rad = b.r * (0.7 + 0.3 * k) + wob;
      dummy.position.set(Math.cos(b.a) * rad, TANK_Y + 18 + k * (WATER - 19), Math.sin(b.a) * rad);
      dummy.scale.setScalar(b.s * (0.7 + k * 0.9 + boil * 1.5 * b.s));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
    next();
  });
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, BUBBLES]}
      frustumCulled={false}
      userData={{ noShadow: true, noFrame: true }}
      renderOrder={2}
    >
      <sphereGeometry args={[1.5, 14, 10]} />
      <Material color="#f3fbff" roughness={0.05} transparent opacity={0.62} depthWrite={false} />
    </instancedMesh>
  );
}

const SENSOR_Y = TANK_Y + 92;
const SENSOR_ANGLE = [0.62, 1.02, 1.42];
const SENSOR_COLOR = ['#3f7fe0', '#2f9e63', '#a463c9'];
const PANEL: Vec3 = [160, 0, 6];

const onTank = (angle: number, y: number, out = 0): Vec3 => [
  Math.sin(angle) * (R + out),
  y,
  Math.cos(angle) * (R + out),
];

/** Sensors in aluminium lugs under a steel strap; sensor A can come off. */
function Sensors({ n, fault }: { n: number; fault: HeaterFault }) {
  const strap = useDisposable(
    () =>
      lathe(
        [
          [R + 0.3, SENSOR_Y - 5],
          [R + 1.1, SENSOR_Y - 5],
          [R + 1.1, SENSOR_Y + 5],
          [R + 0.3, SENSOR_Y + 5],
          [R + 0.3, SENSOR_Y - 5],
        ],
        112,
      ),
    [],
  );
  const lug = useDisposable(
    () => merge([box(9, 20, 3, 0, -10, 1.6), box(6.4, 14, 3.6, 0, -4, 4)]),
    [],
  );
  return (
    <group>
      <mesh geometry={strap}>
        <Steel />
      </mesh>
      {Array.from({ length: n }, (_, i) => {
        const loose = i === 0 && fault === 'solto';
        const cut = i === 0 && fault === 'aberto';
        const at = loose ? onTank(0.5, SENSOR_Y - 44, 32) : onTank(SENSOR_ANGLE[i]!, SENSOR_Y);
        const entry: Vec3 = [PANEL[0] - 44, 62 - i * 9, PANEL[2] + 20];
        const top: Vec3 = [at[0], at[1] - 9, at[2] + 4];
        const mid: Vec3 = [
          (top[0] + entry[0]) / 2,
          Math.min(top[1], entry[1]) - 18 + i * 8,
          Math.max(top[2], entry[2]) + 14 - i * 6,
        ];
        const color = SENSOR_COLOR[i]!;
        return (
          <group key={i}>
            <group position={at} rotation={loose ? [0.5, 0.9, 0.5] : [0, SENSOR_ANGLE[i]!, 0]}>
              <mesh geometry={lug}>
                <Material preset="aluminum" roughness={0.38} />
              </mesh>
              <mesh position={[0, -9.6, 3.6]}>
                <cylinderGeometry args={[2.3, 2.6, 7, 24]} />
                <Material preset="rubber" color={color} roughness={0.55} />
              </mesh>
              <Tag
                text={'ABC'[i]!}
                width={6}
                height={6.5}
                position={[0, 3.2, 5.95]}
                color="#15181c"
              />
              <Anchor name={`wh-${'abc'[i]}`} position={[0, 6, 7]} />
            </group>
            {cut ? (
              <>
                <Wire
                  points={[
                    top,
                    [top[0] + 7, top[1] - 12, top[2] + 7],
                    [top[0] + 16, top[1] - 15, top[2] + 12],
                  ]}
                  radius={1.5}
                  smooth
                  material={{ preset: 'pvc', color }}
                />
                <Wire
                  points={[
                    [top[0] + 27, top[1] - 25, top[2] + 10],
                    [(top[0] + entry[0]) / 2 + 14, entry[1] - 12, entry[2] + 10],
                    entry,
                  ]}
                  radius={1.5}
                  smooth
                  material={{ preset: 'pvc', color }}
                />
                {/* Bare strands at the break. */}
                {[-0.5, 0, 0.5].map((k) => (
                  <Wire
                    key={k}
                    points={[
                      [top[0] + 16, top[1] - 15, top[2] + 12],
                      [top[0] + 20, top[1] - 15.5 + k * 3, top[2] + 13 + k * 2],
                    ]}
                    radius={0.35}
                    material={{ preset: 'copper' }}
                  />
                ))}
              </>
            ) : (
              <Wire
                points={[top, mid, entry]}
                radius={1.5}
                smooth
                material={{ preset: 'pvc', color }}
              />
            )}
          </group>
        );
      })}
    </group>
  );
}

const CUTOFF_ANGLE = -0.5;
const CUTOFF_Y = TANK_Y + 128;

/** Bimetal disc thermostat on its own bracket, in series with the mains side. */
function Cutoff() {
  return (
    <group>
      <group position={onTank(CUTOFF_ANGLE, CUTOFF_Y)} rotation={[0, CUTOFF_ANGLE, 0]}>
        <mesh position={[0, 0, 1]}>
          <boxGeometry args={[36, 11, 1.2]} />
          <Steel />
        </mesh>
        <mesh position={[0, 0, 3.4]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[10.5, 10.5, 4, 48]} />
          <Material preset="aluminum" roughness={0.36} />
        </mesh>
        <mesh position={[0, 0, 9]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[9, 9.6, 8, 48]} />
          <Material color="#231a16" roughness={0.5} />
        </mesh>
        {[-5, 5].map((x) => (
          <mesh key={x} position={[x, 0, 16]}>
            <boxGeometry args={[0.9, 6.3, 8]} />
            <Material preset="tin" />
          </mesh>
        ))}
        {[-14.5, 14.5].map((x) => (
          <mesh key={x} position={[x, 0, 2.2]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[2.6, 2.6, 2, 24]} />
            <Material preset="nickel" />
          </mesh>
        ))}
        <Tag text="80 °C" width={13} height={5} position={[0, 0, 13.2]} color="#f2e9dc" />
      </group>
      <Anchor name="wh-cutoff" position={onTank(CUTOFF_ANGLE, CUTOFF_Y + 9, 12)} />
    </group>
  );
}

function Controller({ reading, heating, safe, fault }: ReturnType<typeof resolve>) {
  const red = emission('#ff2a1c', safe ? 1 : 0, 3.2);
  const green = emission('#35ff8a', safe ? 0 : 1, 2.2);
  const stuck = fault === 'rele';
  const text = Number.isFinite(reading) ? `${Math.round(reading)}°C` : '--';
  const alarm = useRef<Group>(null);
  return (
    <group position={PANEL}>
      <RoundedBox size={[92, 12, 92]} radius={4} position={[0, 6, 0]}>
        <Material preset="absDark" roughness={0.5} />
      </RoundedBox>
      <RoundedBox size={[88, 124, 40]} radius={5} position={[0, 74, -18]}>
        <Material preset="absWhite" color="#d9dcdd" roughness={0.42} />
      </RoundedBox>
      <RoundedBox size={[70, 30, 3]} radius={1.4} position={[0, 112, 2.6]}>
        <Material color="#0b0c0e" roughness={0.08} clearcoat={1} clearcoatRoughness={0.04} />
      </RoundedBox>
      <Display
        text={text}
        width={58}
        height={22}
        position={[0, 112, 4.5]}
        color={safe ? '#ff6a55' : '#7fe0ff'}
      />
      <Tag
        text="LEITURA DO SENSOR A"
        width={60}
        height={4.6}
        position={[0, 91, 2.3]}
        color="#4b5056"
      />
      <group ref={alarm} position={[-24, 76, 2.4]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[5, 5, 4, 36]} />
          <Material preset="chrome" roughness={0.25} />
        </mesh>
        <mesh position={[0, 0, 2]}>
          <sphereGeometry args={[3.9, 28, 18]} />
          <Material color={safe ? '#ff4034' : '#571a15'} roughness={0.18} {...red} />
        </mesh>
        <GlowSprite color="#ff3a2a" intensity={safe ? 1 : 0} size={44} position={[0, 0, 6]} />
        <Tag text="ALARME" width={22} height={4.4} position={[0, -9.5, 0]} color="#4b5056" />
      </group>
      <group position={[24, 76, 2.4]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[5, 5, 4, 36]} />
          <Material preset="chrome" roughness={0.25} />
        </mesh>
        <mesh position={[0, 0, 2]}>
          <sphereGeometry args={[3.9, 28, 18]} />
          <Material color={safe ? '#1e4a30' : '#8effc0'} roughness={0.18} {...green} />
        </mesh>
        <Tag text="NORMAL" width={22} height={4.4} position={[0, -9.5, 0]} color="#4b5056" />
      </group>
      {/* Two sugar-cube relays on the ledge: clear covers show the armature. */}
      {[-21, 21].map((x, i) => {
        const closed = !safe && heating ? true : i === 0 && stuck;
        return (
          <group key={x} position={[x, 12, 24]}>
            <mesh position={[0, 2, 0]}>
              <boxGeometry args={[30, 4, 28]} />
              <Material preset="pbtBlue" />
            </mesh>
            <mesh position={[-5, 15, 0]}>
              <cylinderGeometry args={[6.6, 6.6, 20, 40]} />
              <Material preset="magnetWire" />
            </mesh>
            <mesh position={[0, 26, 0]} rotation={[0, 0, closed ? 0 : 0.14]}>
              <boxGeometry args={[21, 1.2, 12]} />
              <Material preset="nickel" />
            </mesh>
            <mesh position={[9.5, 14, 0]}>
              <boxGeometry args={[1, 22, 9]} />
              <Material preset="brass" />
            </mesh>
            <mesh position={[9.5, closed ? 24.6 : 23.4, 0]}>
              <cylinderGeometry args={[2, 2, 1.8, 24]} />
              <Material
                preset={i === 0 && stuck ? undefined : 'tin'}
                color={i === 0 && stuck ? '#3b2a22' : undefined}
                roughness={i === 0 && stuck ? 0.9 : 0.3}
              />
            </mesh>
            <GlowSprite
              color="#ff8a3a"
              intensity={i === 0 && stuck ? 0.7 : 0}
              size={18}
              position={[9.5, 24, 8]}
            />
            <mesh position={[0, 18, 0]} userData={{ noShadow: true }} renderOrder={2}>
              <boxGeometry args={[28.5, 30, 26.5]} />
              <Material
                color="#dfeefc"
                transparent
                opacity={0.17}
                roughness={0.05}
                depthWrite={false}
                clearcoat={1}
              />
            </mesh>
            <Tag
              text={i ? 'RELÉ 2' : 'RELÉ 1'}
              width={18}
              height={4.6}
              position={[0, 2, 14.2]}
              color="#ffffff"
            />
          </group>
        );
      })}
      <Anchor name="wh-relays" position={[0, 46, 24]} />
    </group>
  );
}

/** Power path: relay 1, relay 2, cutoff (when there is one) and the element. */
function Wiring({ cutoff }: { cutoff: boolean }) {
  const red = { preset: 'pvc', color: '#c8231b' } as const;
  const blue = { preset: 'pvc', color: '#2a5bb8' } as const;
  const out: Vec3 = [PANEL[0] - 44, 22, PANEL[2] - 14];
  const cut = onTank(CUTOFF_ANGLE, CUTOFF_Y, 17);
  return (
    <group>
      {cutoff ? (
        <>
          <Wire
            points={[
              out,
              [70, 16, -76],
              [-40, 30, -88],
              [-96, 100, -30],
              [cut[0] - 24, cut[1] + 6, cut[2] - 2],
              [cut[0] - 5, cut[1], cut[2] + 1],
            ]}
            radius={2}
            smooth
            material={red}
          />
          <Wire
            points={[
              [cut[0] + 5, cut[1], cut[2] + 3],
              [cut[0] + 9, cut[1] - 16, cut[2] + 13],
              [cut[0] - 6, 60, cut[2] + 18],
              [-44, 20, R + 14],
            ]}
            radius={2}
            smooth
            material={red}
          />
        </>
      ) : (
        <Wire
          points={[out, [96, 7, 40], [30, 5, R + 28], [-30, 14, R + 16]]}
          radius={2}
          smooth
          material={red}
        />
      )}
      <Wire
        points={[
          [out[0], 22, out[2] - 10],
          [98, 9, -34],
          [R + 14, 16, -22],
        ]}
        radius={2}
        smooth
        material={blue}
      />
    </group>
  );
}
