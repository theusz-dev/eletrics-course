/**
 * The study board of module 24 (projeto de placas): a relay module designed
 * from scratch in the lessons. 62 × 40 mm double-sided FR-4, green mask, two
 * terminal blocks, a BC337 driving a 5 V relay, the freewheeling diode, the
 * LED and two milled isolation slots. Layout and routing in
 * `_driver-board-layout.ts`; `tracks` takes the student's own routing.
 */
import { useMemo } from 'react';
import { Anchor } from '../core/view';
import { GlowSprite } from '../fx/glow';
import { boardPoint, type Point } from '../pcb/layout';
import type { PartMeta, PartProps, Vec3 } from '../types';
import {
  decodeTracks,
  DRIVER_BOARD,
  DRIVER_PARTS,
  DRIVER_SLOTS,
  driverBoardLayout,
  driverPart,
  encodeTracks,
  REFERENCE_TRACKS,
} from './_driver-board-layout';
import { BakeBlock, BakeLayer, BakePart, BatchRoot } from './_gate-batch';
import { SlottedBoard } from './_gate-board';
import Diode from './diode';
import ElectrolyticCapacitor from './electrolytic-capacitor';
import Led, { LED_COLORS } from './led';
import Relay from './relay';
import Resistor from './resistor';
import ScrewTerminal from './screw-terminal';
import TransistorTo92 from './transistor-to92';

export interface RelayDriverBoardProps {
  /** Routing as `encodeTracks` writes it; empty leaves the board unrouted. */
  tracks?: string;
  /** Ground plane under the command side. */
  plane?: boolean;
  /** Components mounted and soldered; false shows the bare board from the factory. */
  assembled?: boolean;
  /** Relay energized (LD1 lit, armature pulled). */
  relayOn?: boolean;
  /** Annotations with the name of each part. */
  labels?: boolean;
}

const { width: W, height: H, thickness: T } = DRIVER_BOARD;
const REFS = DRIVER_PARTS.map((p) => p.ref);
const REFERENCE = encodeTracks(REFERENCE_TRACKS);

const resolve = (props: PartProps) =>
  ({ ...meta.defaults, ...props }) as Required<RelayDriverBoardProps>;

const on = ([x, y]: Point, up = 0): Vec3 => {
  const [px, py, pz] = boardPoint(DRIVER_BOARD, [x, y]);
  return [px, py + up, pz];
};

export const meta: PartMeta = {
  id: 'relay-driver-board',
  label: 'Placa do módulo de relé (projeto do curso)',
  category: 'placas',
  summary:
    'Módulo de relé de 5 V projetado no módulo 24: bornes, transistor BC337, diodo de roda livre, LED, relé, plano de terra no lado do comando e fendas de isolação.',
  defaults: {
    tracks: REFERENCE,
    plane: true,
    assembled: true,
    relayOn: false,
    labels: true,
  },
  controls: {
    plane: { kind: 'toggle', label: 'Plano de terra' },
    assembled: { kind: 'toggle', label: 'Componentes montados' },
    relayOn: { kind: 'toggle', label: 'Relé ligado' },
    labels: { kind: 'toggle', label: 'Anotações com o nome das peças' },
  },
  annotations: (props) => {
    const p = resolve(props);
    if (!p.labels) return [];
    const layers = [
      { anchor: 'pcb-silk', text: 'Serigrafia' },
      { anchor: 'pcb-copper', text: 'Cobre de cima: as trilhas' },
      { anchor: 'pcb-substrate', text: 'FR-4 de 1,6 mm' },
    ].map((n) => ({ at: [0, 0, 0] as Vec3, ...n, exploded: true }));
    if (!p.assembled) return layers;
    return [
      ...DRIVER_PARTS.map((part) => ({
        at: [0, 0, 0] as Vec3,
        anchor: `dv-${part.ref}`,
        text: `${part.ref}: ${part.name}`,
      })),
      ...layers,
    ];
  },
  explode: true,
  describe: (props) => {
    const p = resolve(props);
    const routed = decodeTracks(String(p.tracks)).length;
    const parts = [
      `Placa de módulo de relé de ${W} × ${H} mm, verde, com duas fendas de isolação ao lado do relé.`,
      `${routed} ${routed === 1 ? 'trilha desenhada' : 'trilhas desenhadas'} na face de cima${p.plane ? ' e plano de terra embaixo, só do lado do comando' : ', sem plano de terra'}.`,
    ];
    parts.push(
      p.assembled
        ? `Montada: borne de entrada à esquerda, transistor e diodo no meio, relé ${p.relayOn ? 'ligado' : 'desligado'} e borne de saída à direita.`
        : 'Sem componentes, como chega do fabricante.',
    );
    return parts.join(' ');
  },
  view: [0.2, 1.4, 0.95],
};

export default function RelayDriverBoard(props: RelayDriverBoardProps) {
  const p = resolve(props as PartProps);
  const layout = useMemo(
    () =>
      driverBoardLayout({
        tracks: decodeTracks(String(p.tracks)),
        plane: p.plane,
        soldered: p.assembled,
      }),
    [p.tracks, p.plane, p.assembled],
  );
  const lit = p.assembled && p.relayOn;

  const place = (ref: string, up: number) => {
    const part = driverPart(ref);
    return {
      position: on(part.at, up),
      rotation: [0, (part.deg * Math.PI) / 180, 0] as Vec3,
    };
  };
  const anchors = (
    <>
      {DRIVER_PARTS.map((part) => (
        <Anchor key={part.ref} name={`dv-${part.ref}`} position={on(part.at, part.height + 0.5)} />
      ))}
    </>
  );
  const resistor = (ref: string) => (
    <BakeBlock key={ref} id={ref}>
      <BakePart {...place(ref, -T - 1.4)}>
        <Resistor ohms={1000} leads="dobrados" leadDrop={1.2 + 1 + T + 1.4} />
      </BakePart>
    </BakeBlock>
  );

  return (
    <BatchRoot blocks={REFS} highlight={[]} cutNormal={[0, 0, -1]} cutThrough={[0, 0, H / 2]}>
      <SlottedBoard layout={layout} slots={DRIVER_SLOTS} />
      {p.assembled && (
        <BakeLayer
          lift={[0, 30, -15]}
          extras={
            <>
              {anchors}
              <GlowSprite
                always
                color={LED_COLORS.verde.light}
                intensity={lit ? 0.75 : 0}
                size={9}
                position={on(driverPart('LD1').at, 4.2)}
              />
            </>
          }
        >
          <BakeBlock id="J1">
            <BakePart {...place('J1', -3.5)}>
              <ScrewTerminal ways={3} pitch={5.08} color="azul" screwTurns={0} />
            </BakePart>
          </BakeBlock>
          <BakeBlock id="J2">
            <BakePart {...place('J2', -3.5)}>
              <ScrewTerminal ways={3} pitch={5.08} color="azul" screwTurns={0} />
            </BakePart>
          </BakeBlock>
          <BakeBlock id="C1">
            <BakePart {...place('C1', -7.5)}>
              <ElectrolyticCapacitor farads={100e-6} voltage={25} sleeve="preto" leadLength={4} />
            </BakePart>
          </BakeBlock>
          {resistor('R1')}
          {resistor('R2')}
          <BakeBlock id="LD1">
            <BakePart {...place('LD1', -6)}>
              <Led size={3} color="verde" brightness={lit ? 1 : 0} leadLength={5} />
            </BakePart>
          </BakeBlock>
          <BakeBlock id="Q1">
            <BakePart {...place('Q1', -3)}>
              <TransistorTo92 code="BC337" pinout="CBE" type="npn" leadLength={6} />
            </BakePart>
          </BakeBlock>
          <BakeBlock id="D1">
            <BakePart {...place('D1', 0.9 + 0.6 - 9)}>
              <Diode variant="sinal" leads="dobrados" />
            </BakePart>
          </BakeBlock>
          <BakeBlock id="K1">
            <BakePart {...place('K1', -3.5)}>
              <Relay coilVoltage={5} energized={lit} />
            </BakePart>
          </BakeBlock>
        </BakeLayer>
      )}
    </BatchRoot>
  );
}
