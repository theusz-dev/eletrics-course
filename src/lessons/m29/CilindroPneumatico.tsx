/*
 * Lesson 29.3: a double-acting cylinder on a 5/2 valve with one solenoid and
 * a spring, or with two solenoids. The student drives the coils, cuts the
 * 24 V or the air and watches the rod and the magnetic sensors.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  airPerCycle,
  CYLINDER,
  forces,
  initialPneumatic,
  sensors,
  spoolFor,
  stepPneumatic,
  type Commands,
  type ValveKind,
} from './pneumatica';
import { Check, Choices, Head, IoLed, Readout, Slider } from './ui';
import '../m00/widget.css';
import './m29.css';

const TICK = 30;

export default function CilindroPneumatico() {
  const titleId = useId();
  const [kind, setKind] = useState<ValveKind>('simples');
  const [cmd, setCmd] = useState<Commands>({ y1: false, y2: false, power: true, air: true });
  const [pressure, setPressure] = useState(6);
  const [state, setState] = useState(initialPneumatic);
  const ref = useRef({ kind, cmd });
  useEffect(() => {
    ref.current = { kind, cmd };
  }, [kind, cmd]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setState((s) => stepPneumatic(s, ref.current.kind, ref.current.cmd, TICK));
    }, TICK);
    return () => window.clearInterval(id);
  }, []);

  const set = (patch: Partial<Commands>) => setCmd((c) => ({ ...c, ...patch }));
  const b = sensors(state);
  const f = forces(pressure);
  const spool = spoolFor(kind, state.spool, cmd);
  const rod = (state.x / CYLINDER.stroke) * 100;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <Head
        id={titleId}
        kicker="Pneumática"
        title="Cilindro de dupla ação e válvula 5/2"
        lead="Ligue e desligue as bobinas, corte a energia e o ar, e veja o que o cilindro faz em cada tipo de válvula."
      />
      <div className="lw__body">
        <Choices
          legend="Válvula"
          value={kind}
          options={[
            { value: 'simples', label: 'Simples solenoide (retorno por mola)' },
            { value: 'duplo', label: 'Duplo solenoide' },
          ]}
          onChange={(k) => {
            setKind(k);
            setCmd((c) => ({ ...c, y2: false }));
          }}
        />
        <div className="lw__controls lw__controls--cols">
          <Check label="Bobina Y1 (avança)" checked={cmd.y1} onChange={(v) => set({ y1: v })} />
          {kind === 'duplo' && (
            <Check label="Bobina Y2 (recua)" checked={cmd.y2} onChange={(v) => set({ y2: v })} />
          )}
          <Check
            label="24 V das saídas ligado"
            checked={cmd.power}
            onChange={(v) => set({ power: v })}
          />
          <Check label="Ar comprimido ligado" checked={cmd.air} onChange={(v) => set({ air: v })} />
        </div>
        <svg
          viewBox="0 0 480 150"
          className="m29__pneu"
          role="img"
          aria-label={`Haste ${formatNumber(state.x, 0)} mm para fora. Válvula na posição ${spool === 'avanca' ? 'avançar' : 'recuar'}.`}
        >
          {/* Valve: two squares, the active one in front of the ports. */}
          <g transform="translate(30 92)">
            <rect
              x={spool === 'avanca' ? 0 : 40}
              y="0"
              width="40"
              height="34"
              className="m29__pneu-valv"
              data-ativa="true"
            />
            <rect
              x={spool === 'avanca' ? 40 : 0}
              y="0"
              width="40"
              height="34"
              className="m29__pneu-valv"
            />
            <text x="40" y="50" textAnchor="middle">
              {spool === 'avanca' ? 'ar para trás do êmbolo' : 'ar para a frente do êmbolo'}
            </text>
            <rect
              x="-26"
              y="8"
              width="20"
              height="18"
              className="m29__pneu-bob"
              data-on={cmd.power && cmd.y1 ? 'true' : undefined}
            />
            <text x="-16" y="21" textAnchor="middle" className="m29__pneu-bobtxt">
              Y1
            </text>
            {kind === 'duplo' ? (
              <>
                <rect
                  x="86"
                  y="8"
                  width="20"
                  height="18"
                  className="m29__pneu-bob"
                  data-on={cmd.power && cmd.y2 ? 'true' : undefined}
                />
                <text x="96" y="21" textAnchor="middle" className="m29__pneu-bobtxt">
                  Y2
                </text>
              </>
            ) : (
              <path d="M86 17 l4 -8 l4 16 l4 -16 l4 16 l4 -8" className="m29__pneu-mola" />
            )}
          </g>
          <path
            d="M60 92 V60 H180 V48"
            className="m29__pneu-tubo"
            data-ar={cmd.air && spool === 'avanca' ? 'true' : undefined}
          />
          <path
            d="M80 92 V70 H330 V48"
            className="m29__pneu-tubo"
            data-ar={cmd.air && spool === 'recua' ? 'true' : undefined}
          />
          {/* Cylinder. */}
          <rect x="170" y="14" width="180" height="34" rx="4" className="m29__pneu-camisa" />
          <rect x={176 + rod * 1.5} y="17" width="10" height="28" className="m29__pneu-embolo" />
          <rect x={186 + rod * 1.5} y="27" width="190" height="8" className="m29__pneu-haste" />
          <circle
            cx="182"
            cy="10"
            r="5"
            className="m29__pneu-sensor"
            data-on={b.b0 ? 'true' : undefined}
          />
          <text x="182" y="8" dy="-6" textAnchor="middle">
            B0
          </text>
          <circle
            cx="335"
            cy="10"
            r="5"
            className="m29__pneu-sensor"
            data-on={b.b1 ? 'true' : undefined}
          />
          <text x="335" y="8" dy="-6" textAnchor="middle">
            B1
          </text>
        </svg>
        <div className="m29__ios">
          <IoLed tag="I0" name="B0 recuado" on={b.b0} />
          <IoLed tag="I1" name="B1 avançado" on={b.b1} />
        </div>
        <Slider
          label="Pressão da rede"
          value={pressure}
          min={2}
          max={8}
          step={0.5}
          unit="bar"
          decimals={1}
          onChange={setPressure}
        />
        <div className="m29__readouts">
          <Readout label="Força para avançar">{formatNumber(f.advance, 0)} N</Readout>
          <Readout label="Força para recuar">{formatNumber(f.retract, 0)} N</Readout>
          <Readout label="Ar livre por ciclo">{formatNumber(airPerCycle(pressure), 2)} L</Readout>
        </div>
        <p className="lw__note">
          Cilindro de Ø {CYLINDER.bore} mm, haste de Ø {CYLINDER.rod} mm, curso de {CYLINDER.stroke}{' '}
          mm. Forças teóricas, sem atrito.
        </p>
      </div>
    </section>
  );
}
