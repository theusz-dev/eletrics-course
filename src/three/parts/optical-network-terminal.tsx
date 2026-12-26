/**
 * A generic fiber ONU (optical network terminal), the box the operator
 * installs at home. Typical size of a small one: 150 × 110 × 30 mm. On top,
 * the status lights: POWER, PON, LOS, LAN and Wi-Fi. At the back: the
 * green SC/APC port where the fiber patch cord goes, four RJ45 network
 * ports, the reset hole and the 12 V jack of the external power supply.
 * The cutaway shows the board with the optical module (the BOSA: a laser
 * and a photodiode in one metal tube) next to the fiber port.
 */
import { Anchor } from '../core/view';
import { Material } from '../materials/Material';
import type { PartAnnotation, PartMeta, PartProps } from '../types';

export interface OpticalNetworkTerminalProps {
  los?: boolean;
}

const BOX = { w: 150, h: 30, d: 110 };
const BACK = -BOX.d / 2;

const resolve = (props: PartProps) => ({ los: Boolean({ ...meta.defaults, ...props }.los) });

export const meta: PartMeta = {
  id: 'optical-network-terminal',
  label: 'ONU de fibra óptica',
  category: 'instrumentos',
  summary:
    'ONU genérica, o "modem" da fibra: caixa de 150 × 110 × 30 mm com as luzes POWER, PON e LOS em cima e, atrás, a porta óptica verde SC/APC, quatro portas de rede e a entrada de 12 V.',
  defaults: { los: false },
  controls: { los: { kind: 'toggle', label: 'Sem luz na fibra (LOS)' } },
  annotations: (props) => {
    const p = resolve(props);
    const list: PartAnnotation[] = [
      {
        at: [0, 0, 0],
        anchor: 'onu-luzes',
        text: p.los
          ? 'LOS vermelha: não chega luz suficiente'
          : 'PON acesa fixa: conversando com a OLT',
      },
      {
        at: [0, 0, 0],
        anchor: 'onu-optica',
        text: 'Porta óptica SC/APC (verde): o cordão da fibra',
      },
      {
        at: [0, 0, 0],
        anchor: 'onu-lan',
        text: 'Portas de rede RJ45: o roteador e os computadores',
      },
      { at: [0, 0, 0], anchor: 'onu-energia', text: 'Entrada de 12 V da fonte externa' },
      {
        at: [0, 0, 0],
        anchor: 'onu-bosa',
        text: 'Módulo óptico: laser de 1310 nm e fotodiodo de 1490 nm',
        exploded: false,
      },
    ];
    return list;
  },
  cutaway: true,
  cut: { normal: [0, 1, 0], through: [0, BOX.h - 6, 0] },
  describe: (props) =>
    `Caixa plástica branca, sem marca, de 15 cm por 11 cm e 3 cm de altura. Em cima, perto da frente, uma fileira de luzes: POWER verde, ${
      resolve(props).los ? 'PON apagada e LOS vermelha' : 'PON verde e LOS apagada'
    }, quatro luzes de rede e uma de Wi-Fi. Atrás, da esquerda para a direita: a porta óptica verde com a tampa, quatro portas de rede amarelas, o furo de reset e a entrada redonda da fonte.`,
  view: [-0.35, 0.8, -1],
};

function Led({ x, color, on }: { x: number; color: string; on: boolean }) {
  return (
    <mesh position={[x, BOX.h + 0.3, BOX.d / 2 - 12]}>
      <cylinderGeometry args={[1.3, 1.3, 0.6, 16]} />
      <Material
        color={on ? color : '#d9dcdf'}
        emissive={on ? color : '#000000'}
        emissiveIntensity={on ? 2.2 : 0}
        roughness={0.3}
        metalness={0}
      />
    </mesh>
  );
}

export default function OpticalNetworkTerminal(props: OpticalNetworkTerminalProps) {
  const p = resolve(props as PartProps);
  const leds: { color: string; on: boolean }[] = [
    { color: '#22c55e', on: true },
    { color: '#22c55e', on: !p.los },
    { color: '#ef4444', on: p.los },
    { color: '#22c55e', on: true },
    { color: '#22c55e', on: false },
    { color: '#22c55e', on: false },
    { color: '#22c55e', on: false },
    { color: '#22c55e', on: true },
  ];

  return (
    <group>
      {/* Shell. */}
      <mesh position={[0, BOX.h / 2 + 2, 0]}>
        <boxGeometry args={[BOX.w, BOX.h, BOX.d]} />
        <Material preset="absWhite" clip cutColor="#cfcbc2" />
      </mesh>
      {/* Feet. */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 60, 1, sz * 42]}>
            <cylinderGeometry args={[5, 5, 2, 16]} />
            <Material preset="rubber" />
          </mesh>
        )),
      )}
      {leds.map((l, i) => (
        <Led key={i} x={-42 + i * 12} color={l.color} on={l.on} />
      ))}
      <Anchor name="onu-luzes" position={[-30, BOX.h + 3, BOX.d / 2 - 12]} />
      {/* Inside: board and optical module. */}
      <mesh position={[0, 6, 0]}>
        <boxGeometry args={[BOX.w - 10, 1.6, BOX.d - 10]} />
        <Material preset="solderMask" />
      </mesh>
      <mesh position={[-52, 11, BACK + 24]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[3.2, 3.2, 18, 20]} />
        <Material preset="nickel" />
      </mesh>
      <Anchor name="onu-bosa" position={[-52, 15, BACK + 24]} />
      <mesh position={[10, 8, 0]}>
        <boxGeometry args={[14, 1.4, 14]} />
        <Material preset="epoxyBlack" />
      </mesh>
      {/* Back panel: SC/APC port with its green dust cap. */}
      <mesh position={[-52, 14, BACK - 4]}>
        <boxGeometry args={[9, 10, 8]} />
        <Material color="#1f9a4a" roughness={0.45} metalness={0} />
      </mesh>
      <Anchor name="onu-optica" position={[-52, 20, BACK - 6]} />
      {/* RJ45 ports. */}
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[-26 + i * 18, 13, BACK - 0.5]}>
          <mesh>
            <boxGeometry args={[16, 14, 1.4]} />
            <Material preset="steel" color="#c8ccd0" />
          </mesh>
          <mesh position={[0, 0, -0.3]}>
            <boxGeometry args={[12, 9, 1.6]} />
            <Material preset="absYellow" />
          </mesh>
        </group>
      ))}
      <Anchor name="onu-lan" position={[10, 22, BACK - 1]} />
      {/* Reset hole and DC jack. */}
      <mesh position={[48, 15, BACK - 0.3]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.1, 1.1, 1, 12]} />
        <Material preset="absBlack" />
      </mesh>
      <mesh position={[62, 15, BACK - 1]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[4.5, 4.5, 2.5, 20]} />
        <Material preset="absBlack" />
      </mesh>
      <Anchor name="onu-energia" position={[62, 21, BACK - 2]} />
    </group>
  );
}
