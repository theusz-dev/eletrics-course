/**
 * 5/2 directional valve with a 24 V DC solenoid, in the common size for
 * G1/8 ports (body about 22 mm wide). Single solenoid with spring return, or
 * double solenoid. Five ports: 1 supply below, 2 and 4 to the cylinder on
 * top, 3 and 5 exhausts with silencers. Coil with a DIN connector and an
 * LED, and the manual override button the electrician presses to test the
 * valve without the PLC. Inside: the spool with its lands, which moves to
 * the side of the energised coil. No manufacturer's product is copied.
 */
import { Anchor, Explode } from '../core/view';
import { emission } from '../fx/glow';
import { Material } from '../materials/Material';
import type { PartMeta } from '../types';

type Kind = 'simples' | 'duplo';

export interface SolenoidValveProps {
  kind?: Kind;
  /** Coil Y1 (advance) energised. */
  y1?: boolean;
  /** Coil Y2 (return) energised; double solenoid only. */
  y2?: boolean;
  /** Where the spool is (double solenoid remembers): true = advance side. */
  advanced?: boolean;
}

const BODY_L = 70;
const BODY_W = 22;
const BODY_H = 30;
const Y0 = BODY_H / 2;
const COIL = 30;

const kindOf = (v: unknown): Kind => (v === 'duplo' ? 'duplo' : 'simples');

function spoolAdvanced(p: SolenoidValveProps): boolean {
  if (kindOf(p.kind) === 'simples') return !!p.y1;
  if (p.y1 && !p.y2) return true;
  if (p.y2 && !p.y1) return false;
  return !!p.advanced;
}

export const meta: PartMeta = {
  id: 'solenoid-valve',
  label: 'Válvula direcional 5/2',
  category: 'saidas',
  summary:
    'Válvula pneumática 5/2 com bobina de 24 V, de simples solenoide com mola ou de duplo solenoide, com o carretel que muda de lado por dentro.',
  defaults: { kind: 'simples', y1: false, y2: false, advanced: false },
  controls: {
    kind: {
      kind: 'select',
      label: 'Acionamento',
      options: [
        { value: 'simples', label: 'Simples solenoide e mola' },
        { value: 'duplo', label: 'Duplo solenoide' },
      ],
    },
    y1: { kind: 'toggle', label: 'Bobina Y1' },
    y2: { kind: 'toggle', label: 'Bobina Y2' },
  },
  annotations: (p) => [
    { at: [0, 0, 0], anchor: 'p1', text: 'Via 1: entrada de ar comprimido' },
    { at: [0, 0, 0], anchor: 'p24', text: 'Vias 2 e 4: vão para os dois lados do cilindro' },
    { at: [0, 0, 0], anchor: 'escape', text: 'Vias 3 e 5: escape, com silenciador' },
    { at: [0, 0, 0], anchor: 'bobina', text: 'Bobina 24 V com conector e LED' },
    { at: [0, 0, 0], anchor: 'manual', text: 'Acionamento manual: testa a válvula sem o CLP' },
    ...(kindOf(p.kind) === 'simples'
      ? [
          {
            at: [0, 0, 0] as [number, number, number],
            anchor: 'mola',
            text: 'Mola: sem energia, o carretel volta',
          },
        ]
      : []),
    {
      at: [0, 0, 0],
      anchor: 'carretel',
      text: 'Carretel: liga a via 1 à 2 ou à 4',
      exploded: true,
    },
  ],
  explode: true,
  cutaway: true,
  cut: { normal: [0, 0, -1], through: [0, Y0, 0] },
  describe: (p) =>
    `Válvula 5/2 de ${kindOf(p.kind) === 'duplo' ? 'duplo solenoide' : 'simples solenoide com mola'}, com o carretel do lado de ${spoolAdvanced(p) ? 'avançar' : 'recuar'} o cilindro.`,
  view: [0.6, 0.75, 1.1],
};

function Coil({ side, on }: { side: 1 | -1; on: boolean }) {
  const x = side * (BODY_L / 2 + COIL / 2);
  return (
    <Explode offset={[side * 30, 0, 0]}>
      <mesh position={[x, Y0 + 1, 0]}>
        <boxGeometry args={[COIL, BODY_H + 2, BODY_W + 2]} />
        <Material preset="absBlack" />
      </mesh>
      {/* DIN connector with its LED. */}
      <mesh position={[x, BODY_H + 9, 0]}>
        <boxGeometry args={[24, 14, BODY_W]} />
        <Material preset="absDark" />
      </mesh>
      <mesh position={[x - side * 6, BODY_H + 16.2, 4]}>
        <sphereGeometry args={[1.6, 12, 8]} />
        <Material
          color={on ? '#ffb21f' : '#5a4a2a'}
          roughness={0.3}
          {...emission('#ff9d00', on ? 1.4 : 0)}
        />
      </mesh>
      <mesh position={[x + side * 4, BODY_H + 12, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[4, 4, 8, 16]} />
        <Material preset="rubber" />
      </mesh>
      {side === 1 && <Anchor name="bobina" position={[x, BODY_H + 18, 0]} />}
    </Explode>
  );
}

export default function SolenoidValve(props: SolenoidValveProps) {
  const p = { ...meta.defaults, ...props } as Required<SolenoidValveProps>;
  const kind = kindOf(p.kind);
  const advanced = spoolAdvanced(p);
  const shift = advanced ? 6 : -6;
  const ports: { x: number; up: boolean; label: string }[] = [
    { x: -18, up: true, label: '4' },
    { x: 18, up: true, label: '2' },
  ];

  return (
    <group>
      {/* Body. */}
      <mesh position={[0, Y0, 0]}>
        <boxGeometry args={[BODY_L, BODY_H, BODY_W]} />
        <Material preset="aluminum" clip cutColor="#c7ccd0" />
      </mesh>
      {/* Bore of the spool, seen in the cut. */}
      <mesh position={[0, Y0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[5.2, 5.2, BODY_L - 4, 24]} />
        <Material color="#3a3e42" roughness={0.5} metalness={0.4} />
      </mesh>
      <Explode offset={[0, 40, 0]} delay={0.1}>
        <group position={[shift, Y0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[2.5, 2.5, BODY_L - 6, 16]} />
            <Material preset="steel" />
          </mesh>
          {[-24, -8, 8, 24].map((x) => (
            <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[5, 5, 6, 24]} />
              <Material preset="steel" />
            </mesh>
          ))}
          <Anchor name="carretel" position={[0, 8, 0]} />
        </group>
      </Explode>
      {/* Work ports on top, supply below, exhausts on the side. */}
      {ports.map((port) => (
        <group key={port.label} position={[port.x, BODY_H, 0]}>
          <mesh position={[0, 4, 0]}>
            <cylinderGeometry args={[4.5, 4.5, 8, 6]} />
            <Material preset="brass" />
          </mesh>
          <mesh position={[0, 11, 0]}>
            <cylinderGeometry args={[4, 4, 6, 20]} />
            <Material preset="absBlack" />
          </mesh>
          <mesh position={[0, 14.5, 0]}>
            <cylinderGeometry args={[4.2, 4.2, 1.5, 20]} />
            <Material preset="pbtBlue" />
          </mesh>
        </group>
      ))}
      <Anchor name="p24" position={[18, BODY_H + 16, 0]} />
      <mesh position={[0, BODY_H * 0.35, BODY_W / 2 + 4]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[4.5, 4.5, 8, 6]} />
        <Material preset="brass" />
      </mesh>
      <Anchor name="p1" position={[0, BODY_H * 0.35, BODY_W / 2 + 9]} />
      {[-26, 26].map((x) => (
        <mesh key={x} position={[x, BODY_H * 0.35, BODY_W / 2 + 7]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[4, 4, 14, 16]} />
          <Material preset="brass" color="#8c7a5a" roughness={0.9} />
        </mesh>
      ))}
      <Anchor name="escape" position={[26, BODY_H * 0.35, BODY_W / 2 + 15]} />
      <Coil side={1} on={!!p.y1} />
      {kind === 'duplo' ? (
        <Coil side={-1} on={!!p.y2} />
      ) : (
        <Explode offset={[-20, 0, 0]}>
          <mesh position={[-(BODY_L / 2 + 8), Y0, 0]}>
            <boxGeometry args={[16, BODY_H - 2, BODY_W]} />
            <Material preset="aluminum" />
          </mesh>
          <Anchor name="mola" position={[-(BODY_L / 2 + 8), BODY_H, 0]} />
        </Explode>
      )}
      {/* Manual override on the solenoid side. */}
      <mesh position={[BODY_L / 2 - 6, BODY_H + 1, 0]}>
        <cylinderGeometry args={[3, 3, 3, 16]} />
        <Material preset="absYellow" />
      </mesh>
      <Anchor name="manual" position={[BODY_L / 2 - 6, BODY_H + 3, 0]} />
    </group>
  );
}
