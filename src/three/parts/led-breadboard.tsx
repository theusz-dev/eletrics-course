/**
 * One to six LEDs in series with their resistor on a half breadboard (lesson
 * 9.4). The resistor has the real colour bands of the chosen value and the
 * body of the chosen power rating.
 */
import { Fragment } from 'react';
import { formatNumber } from '../core/format';
import type { PartMeta, PartProps } from '../types';
import {
  BOARD_TOP,
  BoardResistor,
  PoweredBoard,
  RailJumper,
  RowJumper,
  hole,
  resistorPitch,
} from './_board-kit';
import Led, { type LedColor } from './led';

export interface LedBreadboardProps {
  volts?: number;
  ohms?: number;
  /** Power rating of the resistor (W). */
  watts?: number;
  /** LEDs in series, 1 to 6. */
  leds?: number;
  color?: LedColor;
  /** 0 = off, 1 = rated current. */
  brightness?: number;
}

/** Column of the resistor's right lead and of the first anode. */
const START = 10;
const STEP = 3;

const read = (props: PartProps) => {
  const p = { ...meta.defaults, ...props };
  return {
    volts: Number(p.volts) || 0,
    ohms: Number(p.ohms) || 330,
    watts: Number(p.watts) || 0.25,
    leds: Math.max(1, Math.min(6, Math.round(Number(p.leds) || 1))),
    color: p.color as LedColor,
    brightness: Math.max(0, Number(p.brightness) || 0),
  };
};

export const meta: PartMeta = {
  id: 'led-breadboard',
  label: 'LEDs em série na protoboard',
  category: 'semicondutores',
  summary:
    'De um a seis LEDs em série com o resistor limitador, montados numa protoboard e ligados a uma fonte.',
  defaults: { volts: 5, ohms: 330, watts: 0.25, leds: 1, color: 'vermelho', brightness: 0.6 },
  controls: {
    volts: { kind: 'number', label: 'Fonte', min: 3, max: 24, step: 0.1, unit: 'V' },
    ohms: { kind: 'number', label: 'Resistor', min: 10, max: 10000, log: true, unit: 'Ω' },
    watts: {
      kind: 'select',
      label: 'Potência do resistor',
      options: [
        { value: 0.125, label: '1/8 W' },
        { value: 0.25, label: '1/4 W' },
        { value: 0.5, label: '1/2 W' },
        { value: 1, label: '1 W' },
        { value: 2, label: '2 W' },
      ],
    },
    leds: { kind: 'number', label: 'LEDs em série', min: 1, max: 6, step: 1 },
    color: {
      kind: 'select',
      label: 'Cor',
      options: [
        { value: 'vermelho', label: 'Vermelho' },
        { value: 'laranja', label: 'Laranja' },
        { value: 'amarelo', label: 'Amarelo' },
        { value: 'verde', label: 'Verde' },
        { value: 'azul', label: 'Azul' },
        { value: 'branco', label: 'Branco' },
      ],
    },
    brightness: { kind: 'number', label: 'Brilho', min: 0, max: 1.2, step: 0.05 },
  },
  annotations: (props) => {
    const p = read(props);
    const r = hole('h', START - resistorPitch(p.watts) / 2);
    const led = hole('h', START + 0.5);
    return [
      { at: [r[0], BOARD_TOP + 5, r[2]], text: 'Resistor limitador, com as faixas do valor' },
      { at: [led[0], BOARD_TOP + 10, led[2]], text: 'LED: o anodo fica do lado do resistor' },
    ];
  },
  describe: (props) => {
    const p = read(props);
    return `Protoboard com fonte de ${formatNumber(p.volts)} V, resistor de ${formatNumber(p.ohms)} Ω e ${p.leds} ${p.leds > 1 ? 'LEDs' : 'LED'} em série, cor ${p.color}, ${p.brightness > 0 ? 'aceso' : 'apagado'}${p.leds > 1 ? 's' : ''}.`;
  },
  view: [0.3, 0.75, 1],
  stage: { margin: 1.08 },
};

export default function LedBreadboard(props: LedBreadboardProps) {
  const p = read(props as PartProps);
  const first = START - resistorPitch(p.watts);
  const last = START + (p.leds - 1) * STEP + 1;
  return (
    <PoweredBoard volts={`${formatNumber(p.volts)} V`}>
      <RailJumper row="j" column={first} rail="top+" />
      <BoardResistor ohms={p.ohms} watts={p.watts} row="h" end={START} />
      {Array.from({ length: p.leds }, (_, k) => {
        const anode = START + k * STEP;
        const a = hole('h', anode);
        return (
          <Fragment key={k}>
            {/* The LED's anode is on its +X side: half a turn puts it on the left. */}
            <group position={[a[0] + 1.27, BOARD_TOP - 6, a[2]]} rotation={[0, Math.PI, 0]}>
              <Led color={p.color} brightness={p.brightness} leadLength={7} />
            </group>
            {k < p.leds - 1 && (
              <RowJumper row="f" from={anode + 1} to={anode + STEP} color="amarelo" />
            )}
          </Fragment>
        );
      })}
      <RailJumper row="j" column={last} rail="top-" />
    </PoweredBoard>
  );
}
