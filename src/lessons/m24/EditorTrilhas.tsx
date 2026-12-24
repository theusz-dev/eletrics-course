/*
 * Lesson 24.4: a small PCB trace editor over the study board. The student
 * picks a width and the load current, draws each connection from pad to pad
 * (or lets the router do it), watches the missing connections, the rule
 * check and the heating of every trace, and then sees the board in 3D.
 */
import { useId, useMemo, useState, type MouseEvent, type PointerEvent } from 'react';
import Viewer from '../../three/core/Viewer';
import {
  DRIVER_BOARD,
  DRIVER_HOLES,
  DRIVER_PADS,
  DRIVER_SLOTS,
  driverSilk,
  encodeTracks,
  GROUND_PLANE,
  isLoadNet,
  REFERENCE_TRACKS,
  type DriverPad,
  type NetId,
  type Track,
} from '../../three/parts/_driver-board-layout';
import { meta as boardMeta } from '../../three/parts/relay-driver-board';
import type { Point } from '../../three/pcb/layout';
import { formatNumber } from '../m00/formato';
import {
  airwires,
  autoRoute,
  checkRules,
  dogleg,
  NET_LABELS,
  netCurrent,
  RULES,
  traceRise,
} from './roteamento';
import '../m00/widget.css';
import './m24.css';

const WIDTHS = [0.25, 0.4, 0.8, 1.5, 3, 4];
const ROUTE_ORDER: NetId[] = ['COM', 'NA', 'NF', 'BASE', 'SIN', 'LED', 'COL', 'VCC', 'GND'];
const SILK = driverSilk();
const path = (points: Point[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');

/** Colour of a trace by heating, from copper to red. */
function heatColor(rise: number): string {
  if (rise > 60) return '#ff3b21';
  if (rise > RULES.maxRise) return '#ff8a1f';
  if (rise > 10) return '#ffd23f';
  return '#d9a066';
}

const suggested = (net: NetId) => (isLoadNet(net) ? 3 : net === 'VCC' || net === 'COL' ? 0.8 : 0.4);

export default function EditorTrilhas({ poster }: { poster?: string }) {
  const id = useId();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [width, setWidth] = useState(0.4);
  const [load, setLoad] = useState(5);
  const [copper, setCopper] = useState(35);
  const [plane, setPlane] = useState(true);
  const [heat, setHeat] = useState(true);
  const [start, setStart] = useState<DriverPad | null>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [cursor, setCursor] = useState<Point | null>(null);
  const [message, setMessage] = useState('');
  const [show3d, setShow3d] = useState(false);

  const missing = useMemo(() => airwires(tracks, plane), [tracks, plane]);
  const problems = useMemo(() => checkRules(tracks, load, copper), [tracks, load, copper]);
  const bad = useMemo(() => new Set(problems.flatMap((p) => p.tracks)), [problems]);
  const pending = [...new Set(missing.map((w) => w.net))];

  const cancel = () => {
    setStart(null);
    setPoints([]);
    setCursor(null);
  };

  /** Pointer position in board millimetres, snapped to a 0,5 mm grid. */
  const toBoard = (event: MouseEvent<SVGSVGElement>): Point => {
    const svg = event.currentTarget;
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      svg.getScreenCTM()!.inverse(),
    );
    return [Math.round(at.x * 2) / 2, Math.round(at.y * 2) / 2];
  };

  const padAt = ([x, y]: Point) =>
    DRIVER_PADS.find((p) => Math.hypot(p.at[0] - x, p.at[1] - y) <= p.size / 2 + 0.6);

  const click = (event: MouseEvent<SVGSVGElement>) => {
    const at = toBoard(event);
    const pad = padAt(at);
    if (!start) {
      if (!pad) {
        setMessage('Comece a trilha numa ilha (os círculos prateados).');
        return;
      }
      setStart(pad);
      setPoints([pad.at]);
      setWidth(suggested(pad.net));
      setMessage(`Trilha de ${NET_LABELS[pad.net]}. Clique para fazer curvas e termine numa ilha.`);
      return;
    }
    const last = points[points.length - 1]!;
    if (pad && pad.id !== start.id) {
      if (pad.net !== start.net) {
        setMessage(
          `A ilha ${pad.id} é de outra rede (${NET_LABELS[pad.net]}). Ligar as duas faria um curto.`,
        );
        return;
      }
      const all = [...points, ...dogleg(last, pad.at).slice(1)];
      setTracks((t) => [...t, { net: start.net, width, points: all }]);
      setMessage(`Ligação de ${NET_LABELS[start.net]} feita.`);
      cancel();
      return;
    }
    setPoints((p) => [...p, ...dogleg(last, at).slice(1)]);
  };

  const move = (event: PointerEvent<SVGSVGElement>) => {
    if (start) setCursor(toBoard(event));
  };

  const route = (all: boolean) => {
    cancel();
    let next = tracks;
    let failed: NetId | null = null;
    const order = all ? ROUTE_ORDER : pending.slice(0, 1);
    for (const net of order) {
      for (;;) {
        const w = all ? suggested(net) : width;
        const t = autoRoute(net, w, next, plane);
        if (!t) break;
        next = [...next, t];
        if (!all) break;
      }
      if (airwires(next, plane).some((x) => x.net === net) && all) failed ??= net;
    }
    if (next === tracks)
      setMessage(
        pending.length
          ? `O roteador não achou caminho com ${formatNumber(width)} mm. Tente outra largura ou apague uma trilha.`
          : 'Não falta nenhuma ligação.',
      );
    else
      setMessage(
        failed
          ? `Sobrou ligação em ${NET_LABELS[failed]}: apague trilhas que estejam no caminho.`
          : 'Trilha(s) criada(s).',
      );
    setTracks(next);
  };

  const hovered = cursor && start ? dogleg(points[points.length - 1]!, cursor) : null;
  const status = missing.length === 0 && problems.length === 0;

  return (
    <section className="lw editor-trilhas" aria-labelledby={`${id}-title`}>
      <div className="lw__head">
        <p className="lw__kicker">Minieditor de placa</p>
        <h3 className="lw__title" id={`${id}-title`}>
          Roteie o módulo de relé
        </h3>
        <p className="lw__lead">
          Clique numa ilha, faça as curvas e termine em outra ilha da mesma rede. As linhas finas
          tracejadas mostram o que falta ligar.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            Largura da trilha
            <select value={width} onChange={(e) => setWidth(Number(e.target.value))}>
              {WIDTHS.map((w) => (
                <option key={w} value={w}>
                  {formatNumber(w)} mm
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            Cobre da placa
            <select value={copper} onChange={(e) => setCopper(Number(e.target.value))}>
              <option value={35}>35 µm (1 oz, o comum)</option>
              <option value={70}>70 µm (2 oz)</option>
            </select>
          </label>
          <div className="lw__range">
            <div className="lw__range-head">
              <label htmlFor={`${id}-load`}>Corrente da carga</label>
              <span className="num">{formatNumber(load)} A</span>
            </div>
            <input
              id={`${id}-load`}
              type="range"
              min={1}
              max={10}
              step={1}
              value={load}
              onChange={(e) => setLoad(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="lw__check">
              <input type="checkbox" checked={plane} onChange={(e) => setPlane(e.target.checked)} />
              Plano de terra embaixo
            </label>
            <label className="lw__check">
              <input type="checkbox" checked={heat} onChange={(e) => setHeat(e.target.checked)} />
              Mostrar aquecimento
            </label>
          </div>
        </div>

        <div
          className="editor-trilhas__board"
          role="group"
          aria-label="Desenho da placa"
          tabIndex={0}
        >
          <svg
            viewBox={`-1 -1 ${DRIVER_BOARD.width + 2} ${DRIVER_BOARD.height + 2}`}
            role="img"
            aria-label={`Placa vista de cima com ${tracks.length} trilhas e ${missing.length} ligações faltando. A lista abaixo e os botões permitem rotear sem o mouse.`}
            onClick={click}
            onPointerMove={move}
          >
            <rect width={DRIVER_BOARD.width} height={DRIVER_BOARD.height} rx={2} fill="#0b4424" />
            {plane && (
              <path
                d={`${path(GROUND_PLANE)}Z`}
                fill="#17633a"
                stroke="#2c8a57"
                strokeWidth={0.2}
              />
            )}
            {DRIVER_SLOTS.map((s, i) => (
              <line
                key={i}
                x1={s.from[0]}
                y1={s.from[1]}
                x2={s.to[0]}
                y2={s.to[1]}
                stroke="#05080a"
                strokeWidth={s.width}
                strokeLinecap="round"
              />
            ))}
            {SILK.map((s, i) => (
              <path
                key={i}
                d={path(s.points)}
                fill="none"
                stroke="#e8e8e0"
                strokeWidth={s.width}
                strokeLinecap="round"
                opacity={0.7}
              />
            ))}
            {tracks.map((t, i) => (
              <path
                key={i}
                data-track={t.net}
                d={path(t.points)}
                fill="none"
                stroke={
                  heat ? heatColor(traceRise(netCurrent(t.net, load), t.width, copper)) : '#d9a066'
                }
                strokeWidth={t.width}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={bad.has(i) ? 1 : 0.9}
              />
            ))}
            {missing.map((w, i) => (
              <line
                key={i}
                x1={w.from.at[0]}
                y1={w.from.at[1]}
                x2={w.to.at[0]}
                y2={w.to.at[1]}
                stroke="#8fd3ff"
                strokeWidth={0.18}
                strokeDasharray="0.8 0.6"
              />
            ))}
            {hovered && (
              <path
                d={path([...points, ...hovered.slice(1)])}
                fill="none"
                stroke="#fff"
                strokeWidth={width}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.55}
              />
            )}
            {DRIVER_PADS.map((p) => (
              <g key={p.id} data-pad={p.id}>
                {p.shape === 'square' ? (
                  <rect
                    x={p.at[0] - p.size / 2}
                    y={p.at[1] - p.size / 2}
                    width={p.size}
                    height={p.size}
                    fill={start && p.net === start.net ? '#ffe27a' : '#cfd3d6'}
                  />
                ) : (
                  <circle
                    cx={p.at[0]}
                    cy={p.at[1]}
                    r={p.size / 2}
                    fill={start && p.net === start.net ? '#ffe27a' : '#cfd3d6'}
                  />
                )}
                <circle cx={p.at[0]} cy={p.at[1]} r={p.drill / 2} fill="#05080a" />
                <title>{`${p.id}: ${NET_LABELS[p.net]}`}</title>
              </g>
            ))}
            {DRIVER_HOLES.map((h, i) => (
              <circle key={i} cx={h.at[0]} cy={h.at[1]} r={h.drill / 2} fill="#05080a" />
            ))}
          </svg>
        </div>

        <div className="lw__choices">
          <button type="button" className="lw__btn" onClick={() => route(false)}>
            Rotear a próxima ligação
          </button>
          <button type="button" className="lw__btn" onClick={() => route(true)}>
            Rotear o que falta
          </button>
          <button
            type="button"
            className="lw__btn"
            onClick={() => {
              cancel();
              setTracks(REFERENCE_TRACKS);
              setPlane(true);
              setMessage('Roteamento de referência carregado.');
            }}
          >
            Ver o roteamento de referência
          </button>
          <button
            type="button"
            className="lw__btn"
            disabled={!start && tracks.length === 0}
            onClick={() => {
              if (start) cancel();
              else setTracks((t) => t.slice(0, -1));
              setMessage('');
            }}
          >
            {start ? 'Cancelar a trilha' : 'Desfazer a última'}
          </button>
          <button
            type="button"
            className="lw__btn"
            disabled={tracks.length === 0}
            onClick={() => {
              cancel();
              setTracks([]);
              setMessage('Placa limpa.');
            }}
          >
            Apagar tudo
          </button>
        </div>

        <div className="lw__output" aria-live="polite">
          {message && <p className="lw__note">{message}</p>}
          <p className={`lw__status ${status ? 'lw__status--ok' : 'lw__status--warn'}`}>
            <span className="lw__status-dot" aria-hidden="true" />
            <span data-resumo>
              {status
                ? 'Tudo ligado e sem erros de regra: esta placa pode ir para a fabricação.'
                : `${missing.length === 1 ? 'Falta 1 ligação' : `Faltam ${missing.length} ligações`} e há ${problems.length} ${problems.length === 1 ? 'problema' : 'problemas'} de regra.`}
            </span>
          </p>
          {pending.length > 0 && (
            <p className="lw__note">Falta ligar: {pending.map((n) => NET_LABELS[n]).join(', ')}.</p>
          )}
          {problems.length > 0 && (
            <ul className="editor-trilhas__problemas">
              {problems.slice(0, 6).map((p, i) => (
                <li key={i}>{p.message}</li>
              ))}
              {problems.length > 6 && <li>E mais {problems.length - 6}.</li>}
            </ul>
          )}
        </div>

        {show3d ? (
          <div className="placa-3d">
            <Viewer
              part="relay-driver-board"
              props={{ tracks: encodeTracks(tracks), plane, assembled: false, labels: false }}
              height={320}
              poster={poster}
              label="Modelo 3D: a sua placa como sairia da fábrica"
              description={boardMeta.describe?.({
                tracks: encodeTracks(tracks),
                plane,
                assembled: false,
              })}
            />
          </div>
        ) : (
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            onClick={() => setShow3d(true)}
          >
            Ver a minha placa em 3D
          </button>
        )}
      </div>
    </section>
  );
}
