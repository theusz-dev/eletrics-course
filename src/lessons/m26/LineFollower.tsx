/* Lessons 26.6 and 26.9: the line-follower robot on its track, seen from above. */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Frame, Range, Status, Values, fmt } from './Frame';
import { PISTA, ROBOT, type Faults, type Gains, type RobotState } from './seguidor';
import { FollowerController, HISTORY, type Sample } from './seguidor-controller';

const MM = 1000;
const VIEW = { x: -980, y: -570, w: 1960, h: 1140 };

const trackPath = (() => {
  const pts = PISTA.points;
  return `M${pts.map(([x, y]) => `${(x * MM).toFixed(1)} ${(y * MM).toFixed(1)}`).join('L')}Z`;
})();

const START = PISTA.points[0]!;
const START_DIR = (() => {
  const b = PISTA.points[4]!;
  return Math.atan2(b[1] - START[1], b[0] - START[0]);
})();

function Robot({ st }: { st: Readonly<RobotState> }) {
  const deg = (st.heading * 180) / Math.PI;
  const lookahead = ROBOT.lookahead * MM;
  return (
    <g transform={`translate(${st.x * MM} ${st.y * MM}) rotate(${deg})`}>
      <rect className="robo__chassi" x={-55} y={-58} width={lookahead + 70} height={116} rx={14} />
      <rect className="robo__roda" x={-32} y={-80} width={64} height={22} rx={6} />
      <rect className="robo__roda" x={-32} y={58} width={64} height={22} rx={6} />
      <rect className="robo__barra" x={lookahead - 8} y={-45} width={16} height={90} rx={3} />
      {Array.from({ length: ROBOT.sensors }, (_, i) => {
        const y = (i - (ROBOT.sensors - 1) / 2) * ROBOT.spacing * MM;
        const r = st.readings[i] ?? 0;
        return (
          <circle
            key={i}
            cx={lookahead}
            cy={y}
            r={6}
            fill={r > 0.5 ? '#ff3b30' : '#5c1a16'}
            stroke="#fff"
            strokeWidth={1.5}
          />
        );
      })}
      {/* Front arrow. */}
      <path d={`M${lookahead + 22} 0l-14 -9v18z`} fill="#fff" opacity={0.8} />
    </g>
  );
}

function ErrorChart({ history, now }: { history: readonly Sample[]; now: number }) {
  const W = 600;
  const H = 150;
  const pad = { l: 46, r: 10, t: 10, b: 24 };
  const max = 50;
  const x = (t: number) => pad.l + ((t - (now - HISTORY)) / HISTORY) * (W - pad.l - pad.r);
  const y = (e: number) =>
    pad.t + ((max - Math.max(-max, Math.min(max, e))) / (2 * max)) * (H - pad.t - pad.b);
  const points = history
    .filter((s) => s.t >= now - HISTORY)
    .map((s) => `${x(s.t).toFixed(1)},${y(s.e).toFixed(1)}`)
    .join(' ');
  return (
    <svg
      className="robo__grafico"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Gráfico do erro de posição da linha nos últimos quatro segundos"
    >
      {[-40, -20, 0, 20, 40].map((e) => (
        <g key={e}>
          <line className="robo__grade" x1={pad.l} x2={W - pad.r} y1={y(e)} y2={y(e)} />
          <text className="robo__tick" x={pad.l - 6} y={y(e) + 4} textAnchor="end">
            {e}
          </text>
        </g>
      ))}
      <text className="robo__tick" x={W - pad.r} y={H - 6} textAnchor="end">
        erro (mm), últimos 4 s
      </text>
      {points && <polyline className="robo__curva" points={points} />}
    </svg>
  );
}

export interface LineFollowerProps {
  title?: string;
  /** Starting gains. */
  gains?: Partial<Gains>;
  /** Shows the integral gain slider. */
  integral?: boolean;
  /** Planted faults (workshop). */
  faults?: Faults;
}

export default function LineFollower({
  title = 'O robô na pista',
  gains: initial,
  integral = false,
  faults,
}: LineFollowerProps) {
  const [ctl] = useState(() => new FollowerController(initial, faults));
  const snap = useSyncExternalStore(ctl.subscribe, ctl.getSnapshot, ctl.getSnapshot);
  const faultsKey = JSON.stringify(faults ?? {});
  useEffect(() => {
    ctl.setFaults(JSON.parse(faultsKey) as Faults);
  }, [ctl, faultsKey]);
  const { gains, running, slow } = snap;
  const setGains = (g: Gains) => ctl.setGains(g);
  const setSlow = (v: boolean) => ctl.setSlow(v);
  const st = snap.robot;
  const best = st.laps.length ? Math.min(...st.laps) : null;
  const lapNow = st.t - st.lapStart;
  const pwmL = Math.round(st.cmdL * 100);
  const pwmR = Math.round(st.cmdR * 100);
  const wobble = spread(snap.history.filter((s) => s.t > st.t - 2).map((s) => s.e));

  const trailPath = snap.trail.length
    ? `M${snap.trail.map(([x, y]) => `${x.toFixed(0)} ${y.toFixed(0)}`).join('L')}`
    : '';

  return (
    <Frame
      title={title}
      lead={
        <>
          Pista de fita isolante preta de 19 mm sobre papel branco, com {fmt(PISTA.length, 'm', 1)}{' '}
          por volta. O robô tem cinco sensores a {fmt(ROBOT.spacing * MM, 'mm')} um do outro e o
          controle roda {fmt(1 / ROBOT.loop, 'vezes', 0)} por segundo.
        </>
      }
    >
      <svg
        className="robo__pista"
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
        role="img"
        aria-label={`Pista vista de cima com o robô. ${
          st.off
            ? 'O robô saiu da pista.'
            : `Erro atual de ${Math.round(st.error)} milímetros${st.lost ? ', linha perdida' : ''}.`
        }`}
      >
        <path className="robo__fita" d={trackPath} strokeWidth={PISTA.width * MM} />
        <line
          className="robo__largada"
          x1={START[0] * MM - Math.sin(START_DIR) * 40}
          y1={START[1] * MM + Math.cos(START_DIR) * 40}
          x2={START[0] * MM + Math.sin(START_DIR) * 40}
          y2={START[1] * MM - Math.cos(START_DIR) * 40}
        />
        {trailPath && <path className="robo__rastro" d={trailPath} />}
        <Robot st={st} />
      </svg>

      <div className="robo__leituras" aria-label="Leitura dos cinco sensores">
        {Array.from({ length: ROBOT.sensors }, (_, i) => {
          const r = st.readings[i] ?? 0;
          return (
            <div key={i} className="robo__leitura">
              <div
                className="robo__led"
                style={{ background: r > 0.5 ? '#ff3b30' : 'transparent' }}
                aria-hidden="true"
              />
              <span className="num">{formatPercent(r)}</span>
            </div>
          );
        })}
      </div>

      <div className="robo__buttons">
        <button
          type="button"
          className="lw__btn lw__btn--primary"
          disabled={st.off}
          onClick={() => ctl.toggle()}
        >
          {running ? 'Pausar' : st.t > 0 ? 'Continuar' : 'Largar'}
        </button>
        <button type="button" className="lw__btn" onClick={() => ctl.restart()}>
          Recomeçar
        </button>
        <label className="lw__check">
          <input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} />
          Câmera lenta (¼)
        </label>
      </div>

      <div className="lw__controls lw__controls--cols">
        <Range
          label="Velocidade base"
          value={gains.base}
          text={`${gains.base} %`}
          min={20}
          max={100}
          step={5}
          onChange={(base) => setGains({ ...gains, base })}
        />
        <Range
          label="Kp (proporcional)"
          value={gains.kp}
          text={formatGain(gains.kp, 1)}
          min={0}
          max={15}
          step={0.5}
          onChange={(kp) => setGains({ ...gains, kp })}
        />
        <Range
          label="Kd (derivativo)"
          value={gains.kd}
          text={formatGain(gains.kd, 2)}
          min={0}
          max={0.5}
          step={0.05}
          onChange={(kd) => setGains({ ...gains, kd })}
        />
        {integral && (
          <Range
            label="Ki (integral)"
            value={gains.ki}
            text={formatGain(gains.ki, 1)}
            min={0}
            max={20}
            step={1}
            onChange={(ki) => setGains({ ...gains, ki })}
          />
        )}
      </div>

      {running && slow && (
        <p className="lw__note">Câmera lenta: um segundo do robô leva quatro na tela.</p>
      )}

      <ErrorChart history={snap.history} now={Math.max(HISTORY, st.t)} />

      <div className="lw__output" aria-live="polite">
        <Values
          items={[
            ['Volta atual', fmt(lapNow, 's', 1)],
            ['Melhor volta', best === null ? '—' : fmt(best, 's', 2)],
            ['Erro', fmt(st.error, 'mm')],
            ['Zigue-zague', fmt(wobble, 'mm')],
            ['PWM esquerdo / direito', `${pwmL} / ${pwmR} %`],
          ]}
        />
        {st.off ? (
          <Status tone="danger">O robô saiu da pista. Mude os ajustes e aperte Recomeçar.</Status>
        ) : st.lost ? (
          <Status tone="warn">
            Nenhum sensor vê a linha: o robô gira para o lado em que a viu por último.
          </Status>
        ) : wobble > 12 ? (
          <Status tone="warn">O robô está em zigue-zague em cima da linha.</Status>
        ) : (
          <Status tone="ok">
            {st.laps.length
              ? `${st.laps.length} ${st.laps.length === 1 ? 'volta completa' : 'voltas completas'}.`
              : st.t > 0
                ? 'Seguindo a linha.'
                : 'Pronto para largar.'}
          </Status>
        )}
      </div>
    </Frame>
  );
}

/** Standard deviation of the recent error (mm): how much the robot zigzags. */
function spread(values: number[]) {
  if (values.length < 10) return 0;
  const m = values.reduce((a, v) => a + v, 0) / values.length;
  return Math.sqrt(values.reduce((a, v) => a + (v - m) ** 2, 0) / values.length);
}

function formatPercent(r: number) {
  return `${Math.round(r * 100)} %`;
}

function formatGain(v: number, decimals: number) {
  return v.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
