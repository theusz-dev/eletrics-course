/*
 * The sliding gate scene (<Scene3D scene="portao-deslizante">): the 3D gate of
 * the kit (`sliding-gate`) driven by the board logic of ./logica.ts. The
 * student presses the remote, puts something in the photocell beam and
 * turns the automatic close on; the gate, the pinion and the flashing lamp
 * follow, and a line says what the board just did.
 */
import { useEffect, useId, useRef, useState } from 'react';
import Viewer from '../../three/core/Viewer';
import { formatNumber } from '../../lessons/m00/formato';
import { DEFAULTS, initial, limit, press, tick, type GateState } from './logica';
import '../../lessons/m00/widget.css';
import './portao-deslizante.css';

export interface PortaoDeslizanteProps {
  position?: number;
  focus?: 'tudo' | 'motor';
  annotations?: boolean;
  height?: number;
  label: string;
  description: string;
  poster?: string;
}

const STEP = 0.1;

export default function PortaoDeslizante({
  position = 0,
  focus = 'tudo',
  annotations = false,
  height = 420,
  label,
  description,
  poster,
}: PortaoDeslizanteProps) {
  const id = useId();
  const [state, setState] = useState<GateState>(() => initial(position));
  const [obstacle, setObstacle] = useState(false);
  const [autoClose, setAutoClose] = useState(false);
  const live = useRef({ obstacle, autoClose });
  useEffect(() => {
    live.current = { obstacle, autoClose };
  }, [obstacle, autoClose]);

  const busy = state.motion !== 'parado' || state.pause !== null;
  useEffect(() => {
    if (!busy) return;
    const timer = window.setInterval(() => {
      const { obstacle: o, autoClose: a } = live.current;
      setState((s) => tick(s, STEP, o, { ...DEFAULTS, autoClose: a }));
    }, STEP * 1000);
    return () => window.clearInterval(timer);
  }, [busy]);

  const end = limit(state);
  const pct = Math.round(state.position * 100);

  return (
    <div className="lw portao3d" aria-labelledby={`${id}-titulo`}>
      <Viewer
        part="sliding-gate"
        props={{ position: state.position, motion: state.motion, obstacle, focus }}
        annotations={annotations}
        height={height}
        label={label}
        description={description}
        poster={poster}
      />
      <div className="lw__body portao3d__painel">
        <h3 id={`${id}-titulo`} className="lw__sr">
          Comandos do portão
        </h3>
        <div className="lw__controls portao3d__comandos">
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            onClick={() => setState((s) => press(s, obstacle))}
          >
            Apertar o controle remoto
          </button>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={obstacle}
              onChange={(e) => setObstacle(e.target.checked)}
            />
            Pôr um obstáculo no feixe da fotocélula
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={autoClose}
              onChange={(e) => {
                setAutoClose(e.target.checked);
                if (!e.target.checked) setState((s) => ({ ...s, pause: null }));
              }}
            />
            Fechamento automático (pausa de {formatNumber(DEFAULTS.pauseTime)} s)
          </label>
        </div>
        <div className="lw__output portao3d__leituras">
          <div className="portao3d__valores">
            <div>
              <span className="lw__value-label">Motor</span>
              <span className="lw__value">
                {state.motion === 'parado'
                  ? 'Parado'
                  : state.motion === 'abrindo'
                    ? 'Abrindo'
                    : 'Fechando'}
              </span>
            </div>
            <div>
              <span className="lw__value-label">Abertura</span>
              <span className="lw__value">{pct} %</span>
            </div>
            <div>
              <span className="lw__value-label">Fim de curso</span>
              <span className="lw__value">
                {end === 'abertura' ? 'Abertura' : end === 'fechamento' ? 'Fechamento' : 'Nenhum'}
              </span>
            </div>
            <div>
              <span className="lw__value-label">Fechamento automático</span>
              <span className="lw__value">
                {state.pause !== null ? `em ${formatNumber(Math.ceil(state.pause))} s` : '—'}
              </span>
            </div>
          </div>
          <p className="lw__note portao3d__evento" aria-live="polite">
            {state.event}
          </p>
        </div>
      </div>
    </div>
  );
}
