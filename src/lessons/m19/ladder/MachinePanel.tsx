/*
 * The field side of the PLC: buttons, switches and sensors on the inputs, and
 * the simulated devices on the outputs.
 */
import { useReducedMotion } from '../../../three/core/motion';
import {
  BOX_PITCH_MM,
  boxAtSensor,
  type InputDef,
  type MachineDef,
  type MachineState,
  type OutputDef,
} from './machines';
import type { Plc } from './usePlc';

export function Led({ on, tag }: { on: boolean | undefined; tag: string }) {
  return (
    <span className="lad-led" data-on={on ? 'true' : undefined}>
      <span aria-hidden="true" />
      {tag}
      <span className="lw__sr">{on ? ': 1' : ': 0'}</span>
    </span>
  );
}

export function InputControl<S>({ input, plc }: { input: InputDef; plc: Plc<S> }) {
  const { tag, label, kind } = input;
  const on = plc.active.has(tag);
  if (kind === 'sensor') {
    return (
      <span className="lad-input lad-input--sensor">
        {label}
        <Led on={plc.inputs[tag]} tag={tag} />
      </span>
    );
  }
  const momentary = kind === 'botao-na' || kind === 'botao-nf';
  return (
    <button
      type="button"
      className={momentary ? 'lad-input lad-input--push' : 'lad-input'}
      aria-pressed={on}
      data-tag={tag}
      onClick={(e) => {
        if (!momentary) plc.toggle(tag);
        // Activation without pointer or key events (screen readers): a pulse.
        else if (e.detail === 0) {
          plc.press(tag);
          window.setTimeout(() => plc.release(tag), 250);
        }
      }}
      onPointerDown={momentary ? () => plc.press(tag) : undefined}
      onPointerUp={momentary ? () => plc.release(tag) : undefined}
      onPointerLeave={momentary && on ? () => plc.release(tag) : undefined}
      onPointerCancel={momentary ? () => plc.release(tag) : undefined}
      onContextMenu={momentary ? (e) => e.preventDefault() : undefined}
      onKeyDown={
        momentary
          ? (e) => {
              if (e.key !== ' ' && e.key !== 'Enter') return;
              e.preventDefault();
              if (!e.repeat) plc.press(tag);
            }
          : undefined
      }
      onKeyUp={
        momentary
          ? (e) => {
              if (e.key !== ' ' && e.key !== 'Enter') return;
              e.preventDefault();
              plc.release(tag);
            }
          : undefined
      }
      onBlur={momentary && on ? () => plc.release(tag) : undefined}
    >
      {label}
      <Led on={plc.inputs[tag]} tag={tag} />
    </button>
  );
}

function OutputDevice({ output, plc }: { output: OutputDef; plc: Plc<MachineState> }) {
  const on = !!plc.state?.bits[output.tag];
  const reduced = useReducedMotion();
  const turning = output.icon === 'motor';
  const word = turning
    ? on
      ? 'girando'
      : 'parado'
    : output.icon === 'sirene'
      ? on
        ? 'tocando'
        : 'quieta'
      : on
        ? 'aceso'
        : 'apagado';
  return (
    <li className="lad-device" data-on={on ? 'true' : undefined} data-icon={output.icon}>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        {turning ? (
          <g transform={`rotate(${reduced ? 0 : plc.world.angle} 20 20)`}>
            <circle cx="20" cy="20" r="15" />
            <path d="M20 7v26M7 20h26" />
          </g>
        ) : output.icon === 'sirene' ? (
          <>
            <path d="M11 30V19a9 9 0 0 1 18 0v11z" />
            <path d="M6 32h28M20 4v3M5 12l4 2M35 12l-4 2" />
          </>
        ) : (
          <>
            <circle cx="20" cy="20" r="13" />
            <path d="M11 11l18 18M29 11L11 29" />
          </>
        )}
      </svg>
      <span>{output.label}</span>
      <Led on={on} tag={output.tag} />
      <span className="lad-device__word">{word}</span>
    </li>
  );
}

function Conveyor({ plc }: { plc: Plc<MachineState> }) {
  const { travel, delivered } = plc.world;
  const scale = 0.4;
  const boxes = [0, 1, 2, 3]
    .map((k) => ((travel + k * BOX_PITCH_MM) % (4 * BOX_PITCH_MM)) - 90)
    // Boxes enter from the left; the ones not fed yet are not drawn.
    .filter((x) => x > -60 && x + 90 <= travel + 90);
  const detected = boxAtSensor(travel);
  return (
    <svg
      className="lad-conveyor"
      viewBox="0 0 360 80"
      role="img"
      aria-label={`Esteira: ${plc.state?.bits.Q0 ? 'andando' : 'parada'}. ${detected ? 'Há uma caixa no sensor.' : 'Nenhuma caixa no sensor.'} Caixas entregues: ${delivered}.`}
    >
      <rect className="lad-conveyor__belt" x="4" y="50" width="352" height="14" rx="7" />
      {boxes.map((x, i) => (
        <rect key={i} className="lad-conveyor__box" x={x * scale} y="24" width="28" height="26" />
      ))}
      <path
        className="lad-conveyor__sensor"
        d="M108 4v16"
        data-on={detected ? 'true' : undefined}
      />
      <text x="116" y="14">
        S3
      </text>
      <text x="350" y="14" textAnchor="end">
        entregues: {delivered}
      </text>
    </svg>
  );
}

export function MachinePanel({ def, plc }: { def: MachineDef; plc: Plc<MachineState> }) {
  return (
    <div className="lad-machine">
      <div className="lad-machine__bar">
        <button
          type="button"
          role="switch"
          aria-checked={plc.running}
          className={plc.running ? 'lw__btn lw__btn--primary' : 'lw__btn'}
          onClick={() => plc.setRunning(!plc.running)}
        >
          CLP em {plc.running ? 'RUN' : 'STOP'}
        </button>
        <button type="button" className="lw__btn" onClick={plc.restart}>
          Zerar a máquina
        </button>
      </div>
      <fieldset className="lw__group">
        <legend className="lw__legend">Entradas (segure os botões)</legend>
        <div className="lad-inputs">
          {def.inputs.map((input) => (
            <InputControl key={input.tag} input={input} plc={plc} />
          ))}
        </div>
      </fieldset>
      <div className="lw__group">
        <p className="lw__legend">Saídas</p>
        <ul className="lad-devices">
          {def.outputs.map((output) => (
            <OutputDevice key={output.tag} output={output} plc={plc} />
          ))}
        </ul>
      </div>
      {def.id === 'esteira' && <Conveyor plc={plc} />}
    </div>
  );
}
