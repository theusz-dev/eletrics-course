/*
 * Wiring exercise "m16/troca-central" (lesson 16.7): wire the new CD-1 to the
 * loose wires of the old installation. Pick a wire, then a terminal. Touching
 * a wire with the breaker on gives a shock and restarts the exercise. Turning
 * the breaker on and giving the first command shows what the wiring does,
 * computed by ../lessons/m16/scenarios/troca-central.ts.
 */
import { useId, useState, type KeyboardEvent } from 'react';
import {
  TERMINALS,
  WIRES,
  canConnect,
  evaluate,
  terminalById,
  wireById,
  wiresOn,
  type Result,
  type TerminalId,
  type Wire,
  type WireId,
  type Wiring,
} from '../lessons/m16/scenarios/troca-central';
import '../lessons/m00/widget.css';
import './bancada.css';

const VIEW_W = 640;
const VIEW_H = 330;
const BOARD_Y = 30;
const TERM_W = 62;
const TERM_GAP = 8;
const STRIP_X = (VIEW_W - (TERMINALS.length * (TERM_W + TERM_GAP) - TERM_GAP)) / 2;
const TERM_BOTTOM = BOARD_Y + 92;
const termX = (i: number) => STRIP_X + i * (TERM_W + TERM_GAP) + TERM_W / 2;

/** Where each loose end hangs, by group: mains conduit, motor cable, capacitor. */
const ORIGIN: Record<Wire['group'], { x: number; label: string }> = {
  rede: { x: 110, label: 'Do disjuntor' },
  motor: { x: 330, label: 'Do motor' },
  capacitor: { x: 540, label: 'Capacitor' },
};
const END_Y = 262;

function endX(w: Wire): number {
  const same = WIRES.filter((o) => o.group === w.group);
  const i = same.indexOf(w);
  const spread = w.group === 'capacitor' ? 34 : 38;
  return ORIGIN[w.group].x + (i - (same.length - 1) / 2) * spread;
}

function terminalX(wiring: Wiring, w: WireId, t: TerminalId): number {
  const i = TERMINALS.findIndex((x) => x.id === t);
  const on = wiresOn(wiring, t);
  if (on.length < 2) return termX(i);
  return termX(i) + (on.indexOf(w) === 0 ? -10 : 10);
}

type Phase = 'montando' | 'choque';

interface State {
  wiring: Wiring;
  seq: number;
  selected: WireId | null;
  breaker: boolean;
  inv: boolean;
  /** Result of the last power-on or command. */
  result: Result | null;
  commanded: boolean;
  phase: Phase;
  message: string;
}

const START: State = {
  wiring: {},
  seq: 0,
  selected: null,
  breaker: false,
  inv: false,
  result: null,
  commanded: false,
  phase: 'montando',
  message:
    'O disjuntor do portão está desligado e a ausência de tensão foi confirmada. Escolha um fio e depois o borne onde ele vai.',
};

const TRIPS = new Set(['curto', 'curto-terra']);

const activate = (fn: () => void) => (e: KeyboardEvent) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fn();
  }
};

export default function TrocaCentral() {
  const id = useId();
  const [s, setS] = useState<State>(START);
  const shock = (what: string): State => ({
    ...START,
    phase: 'choque',
    message: `Choque! Você ${what} com o disjuntor ligado. Na vida real, isso pode matar. O exercício recomeçou: desligue o disjuntor antes de mexer em qualquer fio.`,
  });

  const pickWire = (w: WireId) =>
    setS((o) => {
      if (o.breaker) return shock(`pegou o ${wireById(w).name}`);
      if (o.selected === w) return { ...o, selected: null, message: 'Você largou o fio.' };
      const where = o.wiring[w];
      return {
        ...o,
        phase: 'montando',
        selected: w,
        message: where
          ? `${cap(wireById(w).name)} na mão (está no borne ${terminalById(where.terminal).name}). Escolha outro borne ou tire o fio do borne.`
          : `${cap(wireById(w).name)} na mão. Agora escolha o borne.`,
      };
    });

  const pickTerminal = (t: TerminalId) =>
    setS((o) => {
      if (o.breaker && o.selected) return shock('encostou um fio num borne');
      if (!o.selected) {
        const on = wiresOn(o.wiring, t);
        return {
          ...o,
          message: on.length
            ? `No borne ${terminalById(t).name}: ${on.map((w) => wireById(w).name).join(' e ')}.`
            : `O borne ${terminalById(t).name} está vazio. Escolha primeiro um fio.`,
        };
      }
      const w = o.selected;
      if (!canConnect(o.wiring, w, t))
        return { ...o, message: `O borne ${terminalById(t).name} já está ocupado.` };
      return {
        ...o,
        wiring: { ...o.wiring, [w]: { terminal: t, seq: o.seq + 1 } },
        seq: o.seq + 1,
        selected: null,
        result: null,
        commanded: false,
        message: `${cap(wireById(w).name)} apertado no borne ${terminalById(t).name}.`,
      };
    });

  const release = () =>
    setS((o) => {
      if (!o.selected) return o;
      if (o.breaker) return shock(`soltou o ${wireById(o.selected).name}`);
      const wiring = { ...o.wiring };
      delete wiring[o.selected];
      return {
        ...o,
        wiring,
        selected: null,
        result: null,
        commanded: false,
        message: `${cap(wireById(o.selected).name)} solto.`,
      };
    });

  const toggleBreaker = () =>
    setS((o) => {
      if (o.breaker)
        return {
          ...o,
          breaker: false,
          commanded: false,
          message:
            o.result?.outcome === 'fusivel'
              ? 'Disjuntor desligado. Com ele desligado, você trocou o fusível queimado por outro de 10 A.'
              : 'Disjuntor desligado. Confirme a ausência de tensão antes de mexer nos fios.',
        };
      const r = evaluate(o.wiring, o.inv);
      if (TRIPS.has(r.outcome))
        return {
          ...o,
          breaker: false,
          selected: null,
          result: r,
          commanded: true,
          message: r.title,
        };
      if (r.outcome === 'fase-direta')
        return {
          ...o,
          breaker: true,
          selected: null,
          result: r,
          commanded: true,
          message: r.title,
        };
      return {
        ...o,
        breaker: true,
        selected: null,
        result: null,
        commanded: false,
        message: r.powered
          ? 'Disjuntor ligado: o LED REDE acendeu. O portão está parado no meio. Dê o primeiro comando.'
          : r.title,
      };
    });

  const command = () =>
    setS((o) => {
      const r = evaluate(o.wiring, o.inv);
      return {
        ...o,
        result: r,
        commanded: true,
        breaker: TRIPS.has(r.outcome) ? false : o.breaker,
        message: r.title,
      };
    });

  const toggleInv = () =>
    setS((o) =>
      o.breaker
        ? { ...o, message: 'Desligue o disjuntor antes de mudar a chave DIP.' }
        : {
            ...o,
            inv: !o.inv,
            result: null,
            commanded: false,
            message: o.inv
              ? 'Chave DIP INV desligada.'
              : 'Chave DIP INV ligada: o sentido inverte pelo programa.',
          },
    );

  const powered = s.breaker && evaluate(s.wiring, s.inv).powered && s.result?.outcome !== 'fusivel';
  const motion = s.commanded && s.result ? s.result.motion : 'parado';
  const r = s.result;
  const selected = s.selected;

  return (
    <section className="lw bancada" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Bancada</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Ligue a central nova
        </h3>
        <p className="lw__lead">
          A central antiga já saiu. Os fios ficaram com as etiquetas dela: C, A e F no motor. Ligue
          tudo na CD-1, terra primeiro e rede por último, e dê o primeiro comando com o portão no
          meio.
        </p>
      </header>

      <div className="bancada__cena">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="bancada__svg"
          role="group"
          aria-label="Bornes de força da CD-1 e os fios soltos"
        >
          {/* Board edge with the terminal strip. */}
          <rect
            x={STRIP_X - 16}
            y={BOARD_Y - 26}
            width={VIEW_W - 2 * STRIP_X + 32}
            height={92}
            rx="6"
            className="bancada__placa"
          />
          <text x={STRIP_X - 6} y={BOARD_Y - 10} className="bancada__placa-txt">
            CD-1 · bornes de força
          </text>
          <g aria-hidden="true">
            <circle
              cx={VIEW_W - STRIP_X - 2}
              cy={BOARD_Y - 14}
              r="5"
              className="bancada__led"
              data-on={powered || undefined}
            />
            <text
              x={VIEW_W - STRIP_X - 12}
              y={BOARD_Y - 10}
              textAnchor="end"
              className="bancada__placa-txt"
            >
              REDE
            </text>
          </g>
          {TERMINALS.map((t, i) => {
            const x = termX(i) - TERM_W / 2;
            const on = wiresOn(s.wiring, t.id);
            const free = !selected || canConnect(s.wiring, selected, t.id);
            const label = `Borne ${t.name}${on.length ? `, com ${on.map((w) => wireById(w).name).join(' e ')}` : ', vazio'}`;
            return (
              <g
                key={t.id}
                role="button"
                tabIndex={0}
                aria-label={label}
                className="bancada__borne"
                data-alvo={(selected && free) || undefined}
                onClick={() => pickTerminal(t.id)}
                onKeyDown={activate(() => pickTerminal(t.id))}
              >
                <rect
                  x={x}
                  y={BOARD_Y}
                  width={TERM_W}
                  height={TERM_BOTTOM - BOARD_Y}
                  rx="4"
                  className="bancada__borne-corpo"
                />
                <text
                  x={termX(i)}
                  y={BOARD_Y + 22}
                  textAnchor="middle"
                  className="bancada__borne-nome"
                >
                  {t.label}
                </text>
                {(t.holds === 2 ? [-10, 10] : [0]).map((dx) => (
                  <g key={dx} transform={`translate(${termX(i) + dx} ${BOARD_Y + 52})`}>
                    <circle r="9" className="bancada__parafuso" />
                    <path d="M-5 0H5" className="bancada__fenda" />
                  </g>
                ))}
                <rect
                  x={x + 8}
                  y={TERM_BOTTOM - 14}
                  width={TERM_W - 16}
                  height="10"
                  rx="2"
                  className="bancada__boca"
                />
              </g>
            );
          })}

          {/* Sources: conduit, motor cable, capacitor. */}
          {(Object.keys(ORIGIN) as Wire['group'][]).map((g) => (
            <g key={g} aria-hidden="true">
              {g === 'capacitor' ? (
                <g transform={`translate(${ORIGIN[g].x} ${VIEW_H - 30})`}>
                  <rect
                    x="-26"
                    y="-22"
                    width="52"
                    height="40"
                    rx="10"
                    className="bancada__capacitor"
                  />
                  <text y="3" textAnchor="middle" className="bancada__cap-txt">
                    25 µF
                  </text>
                </g>
              ) : (
                <rect
                  x={ORIGIN[g].x - 52}
                  y={VIEW_H - 40}
                  width="104"
                  height="30"
                  rx="15"
                  className="bancada__cabo"
                />
              )}
              <text x={ORIGIN[g].x} y={VIEW_H - 2} textAnchor="middle" className="bancada__origem">
                {ORIGIN[g].label}
              </text>
            </g>
          ))}

          {WIRES.map((w) => {
            const c = s.wiring[w.id];
            const x0 = endX(w);
            const y0 = VIEW_H - 40;
            const x1 = c
              ? terminalX(s.wiring, w.id, c.terminal)
              : x0 + (w.group === 'rede' ? -6 : 6);
            const y1 = c ? TERM_BOTTOM - 6 : END_Y;
            const d = c
              ? `M${x0} ${y0} C${x0} ${y0 - 90} ${x1} ${y1 + 110} ${x1} ${y1}`
              : `M${x0} ${y0} C${x0} ${y0 - 22} ${x1} ${y1 + 18} ${x1} ${y1}`;
            const isSel = selected === w.id;
            return (
              <g
                key={w.id}
                className="bancada__fio"
                data-sel={isSel || undefined}
                onClick={() => pickWire(w.id)}
                aria-hidden="true"
              >
                <path d={d} className="bancada__fio-alvo" />
                <path d={d} stroke={w.color} className="bancada__fio-cobre" />
                {w.stripe && <path d={d} stroke={w.stripe} className="bancada__fio-listra" />}
                {!c && (
                  <>
                    <circle cx={x1} cy={y1 - 2} r="3" className="bancada__ponta" />
                    {w.tag && (
                      <g transform={`translate(${x1} ${y1 + 22})`}>
                        <rect
                          x="-11"
                          y="-9"
                          width="22"
                          height="16"
                          rx="2"
                          className="bancada__fita"
                        />
                        <text y="3" textAnchor="middle" className="bancada__fita-txt">
                          {w.tag}
                        </text>
                      </g>
                    )}
                  </>
                )}
              </g>
            );
          })}
        </svg>
        <Gate motion={motion} />
      </div>

      <div className="lw__body bancada__painel">
        <fieldset className="lw__group bancada__fios">
          <legend className="lw__legend">Fios (escolha um, depois o borne)</legend>
          {(['rede', 'motor', 'capacitor'] as const).map((g) => (
            <div key={g} className="bancada__grupo">
              <span className="bancada__grupo-nome">{ORIGIN[g].label}</span>
              {WIRES.filter((w) => w.group === g).map((w) => {
                const c = s.wiring[w.id];
                return (
                  <button
                    key={w.id}
                    type="button"
                    className="bancada__chip"
                    aria-pressed={selected === w.id}
                    onClick={() => pickWire(w.id)}
                  >
                    <span
                      className="bancada__cor"
                      aria-hidden="true"
                      style={{
                        background: w.stripe
                          ? `repeating-linear-gradient(135deg, ${w.color} 0 4px, ${w.stripe} 4px 8px)`
                          : w.color,
                      }}
                    />
                    <span>
                      {w.tag ? <strong>{w.tag}</strong> : null} {w.name}
                    </span>
                    <span className="bancada__onde">
                      {c ? `→ ${terminalById(c.terminal).label}` : 'solto'}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
          <div className="lw__controls">
            <button
              type="button"
              className="lw__btn"
              onClick={release}
              disabled={!selected || !s.wiring[selected]}
            >
              Tirar o fio do borne
            </button>
          </div>
        </fieldset>

        <div className="bancada__comandos">
          <button
            type="button"
            className="lw__btn bancada__disjuntor"
            aria-pressed={s.breaker}
            onClick={toggleBreaker}
          >
            <span
              className="bancada__alavanca"
              aria-hidden="true"
              data-on={s.breaker || undefined}
            />
            {s.breaker ? 'Desligar o disjuntor' : 'Ligar o disjuntor'}
          </button>
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            onClick={command}
            disabled={!powered}
          >
            Dar o primeiro comando
          </button>
          <label className="lw__check">
            <input type="checkbox" checked={s.inv} onChange={toggleInv} />
            Chave DIP INV
          </label>
          <button type="button" className="lw__btn" onClick={() => setS(START)}>
            Recomeçar
          </button>
        </div>

        <p
          className="lw__note bancada__msg"
          data-choque={s.phase === 'choque' || undefined}
          aria-live="polite"
        >
          {s.message}
        </p>

        {r && s.commanded && (
          <div
            className="lw__output bancada__resultado"
            data-tipo={
              r.done ? 'ok' : r.outcome === 'abre' || r.outcome === 'fecha' ? 'aviso' : 'erro'
            }
          >
            <p className="bancada__resultado-titulo">{r.title}</p>
            <p>{r.text}</p>
            <ul className="bancada__checks" aria-label="Conferência da montagem">
              {r.checks.map((c) => (
                <li key={c.text} data-ok={c.ok || undefined}>
                  <span aria-hidden="true">{c.ok ? '✓' : '✗'}</span>
                  <span className="lw__sr">{c.ok ? 'Certo: ' : 'Falta: '}</span>
                  {c.text}
                </li>
              ))}
            </ul>
            {r.done && (
              <p className="bancada__parabens">
                Montagem completa. Agora vêm os ajustes da aula 16.8.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/** The gate seen from above, half open, moving on the first command. */
function Gate({ motion }: { motion: Result['motion'] }) {
  return (
    <svg
      viewBox="0 0 640 46"
      className="bancada__portao"
      role="img"
      aria-label={`Portão: ${motion}`}
    >
      <rect x="40" y="30" width="560" height="4" rx="2" className="bancada__trilho" />
      <rect x="22" y="12" width="18" height="30" className="bancada__pilar" />
      <g className="bancada__folha" data-mov={motion}>
        <rect x="0" y="16" width="300" height="12" rx="2" className="bancada__folha-corpo" />
      </g>
      <text x="610" y="24" textAnchor="end" className="bancada__origem">
        {motion === 'abrindo' ? 'abrindo' : motion === 'fechando' ? 'fechando' : 'parado no meio'}
      </text>
    </svg>
  );
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
