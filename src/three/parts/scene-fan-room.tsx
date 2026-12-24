/**
 * Lesson 17.1: a bedroom with the ceiling fan of the lesson and its wall
 * control. The blades turn at the speed the simulation gives, in its
 * direction; streaks of air and the curtain show where the wind goes. A fan
 * without its motor capacitor hums: it shakes and does not start.
 */
import { useFrame } from '@react-three/fiber';
import { useRef, type ReactNode } from 'react';
import type { Group } from 'three';
import { formatNumber } from '../core/format';
import { useReducedMotion } from '../core/motion';
import type { PartMeta, PartProps } from '../types';
import { AirFlow, Bed, Curtain, Plant, SideTable } from './_scene-furniture';
import { LampLight, Pickable, Room, Shadowed, Slab, Sun, Window } from './_scene-kit';
import CeilingFan from './ceiling-fan';
import WallSwitch from './wall-switch';

export interface FanRoomProps {
  /** Blade speed (rpm); negative turns the other way ("exaustar"). */
  rpm?: number;
  /** Energized but not turning. */
  humming?: boolean;
  on?: boolean;
}

const W = 3400;
const H = 2650;
const D = 3300;

const resolve = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return { rpm: Number(p.rpm) || 0, humming: p.humming === true, on: p.on !== false };
};

export const meta: PartMeta = {
  id: 'scene-fan-room',
  label: 'Quarto com ventilador de teto',
  category: 'cenas',
  summary:
    'Quarto com o ventilador de teto e o controle de parede: as pás giram na rotação da simulação e o ar aparece descendo ou subindo.',
  defaults: { rpm: 380, humming: false, on: true },
  controls: {
    rpm: { kind: 'number', label: 'Rotação', min: -400, max: 400, step: 10, unit: 'rpm' },
    humming: { kind: 'toggle', label: 'Zumbindo sem partir' },
    on: { kind: 'toggle', label: 'Controle ligado' },
  },
  annotations: [
    { at: [0, H - 380, 60], text: 'Ventilador com a haste presa na laje' },
    { at: [1250, 1230, -D / 2 + 30], text: 'Controle de parede: liga, velocidade e sentido' },
    { at: [-W / 2 + 60, 900, 200], text: 'A cortina mostra a força do vento' },
  ],
  describe: (props) => {
    const p = resolve(props);
    if (p.humming) return 'Quarto com o ventilador de teto zumbindo, sem conseguir partir.';
    const rpm = Math.round(Math.abs(p.rpm));
    if (rpm < 5) return 'Quarto com o ventilador de teto parado.';
    return `Quarto com o ventilador de teto girando a ${formatNumber(rpm)} rpm: ${p.rpm > 0 ? 'o ar desce e se espalha pelo chão (ventilar)' : 'o ar sobe pelo meio do quarto (exaustar)'}.`;
  },
  view: [0.62, 0.28, 1],
  stage: { environment: 'interno', environmentIntensity: 0.55, surface: false, margin: 0.92 },
  animated: (props) => Math.abs(resolve(props).rpm) > 1 || resolve(props).humming,
};

/** Trembles by a millimetre or two while the motor hums. */
function Hum({ on, children }: { on: boolean; children: ReactNode }) {
  const ref = useRef<Group>(null);
  const reduced = useReducedMotion();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const k = on && !reduced ? 1 : 0;
    ref.current.rotation.y = Math.sin(clock.elapsedTime * 55) * 0.012 * k;
    ref.current.position.x = Math.sin(clock.elapsedTime * 71) * 1.6 * k;
  });
  return <group ref={ref}>{children}</group>;
}

export default function FanRoom(props: FanRoomProps) {
  const p = resolve(props as PartProps);
  const rpm = p.humming ? 0 : p.rpm;
  const force = Math.min(1, Math.abs(rpm) / 380);
  return (
    <Shadowed>
      <Room size={[W, H, D]} wallColor="#e8e6df" sideColor="#cfd9d6">
        {/* A strip of slab over the fan, so it hangs from something. */}
        <Slab size={[W + 90, 90, 420]} position={[-45, H + 45, -D / 2 + 1250]} finish="reboco" />
        <group position={[-W / 2 + 2, 1350, 160]} rotation={[0, Math.PI / 2, 0]}>
          <Window position={[0, 0, 0]} size={[1300, 1150]} day={0.9} />
        </group>
        <group position={[-W / 2 + 110, 2110, 160]} rotation={[0, Math.PI / 2, 0]}>
          <Curtain position={[-560, 0, 0]} size={[560, 1880]} wind={force * (rpm > 0 ? 1 : 0.35)} />
          <Curtain position={[560, 0, 0]} size={[560, 1880]} wind={force * (rpm > 0 ? 1 : 0.35)} />
        </group>
        <Bed position={[-120, 0, -D / 2 + 1060]} />
        <SideTable position={[920, 0, -D / 2 + 300]} />
        <Plant position={[-W / 2 + 330, 0, -D / 2 + 330]} h={1050} />
        <group position={[0, H - 4, -D / 2 + 1250]}>
          <Hum on={p.humming}>
            <CeilingFan
              rpm={Math.abs(rpm)}
              direction={rpm < 0 ? 'exaustar' : 'ventilar'}
              light={false}
              blades={4}
            />
          </Hum>
        </group>
        <AirFlow
          position={[0, H - 480, -D / 2 + 1250]}
          radius={620}
          height={H - 520}
          flow={(rpm / 380) * 0.9}
        />
        <Pickable id="S1" hit={{ at: [1250, 1230, -D / 2 + 40], size: [260, 300, 70] }}>
          <group position={[1250, 1170, -D / 2 + 2]}>
            <WallSwitch on={p.on} />
          </group>
        </Pickable>
      </Room>
      <Sun from={[2600, 5200, 4200]} target={[0, 900, 0]} radius={3300} intensity={2.1} />
      <LampLight
        position={[-W / 2 + 350, 1500, 160]}
        brightness={1}
        color="#e6f0ff"
        reach={1100}
        level={1}
        down={false}
      />
    </Shadowed>
  );
}
