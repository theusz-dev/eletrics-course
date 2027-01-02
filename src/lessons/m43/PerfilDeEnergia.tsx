/*
 * Lesson 43.8: the current drawn while the sensor is awake, phase by phase,
 * and a bar with where the charge of one reading goes.
 */
import { formatNumber } from '../m00/formato';
import type { budget } from './energia';

const NAMES = ['Ler', 'Wi-Fi', 'TLS e MQTT', 'Publicar'];
const X0 = 46;
const W = 640;
const Y0 = 150;
const MAX_MA = 120;
const yOf = (ma: number) => Y0 - (ma / MAX_MA) * 118;

export default function PerfilDeEnergia({
  b,
  sleepUa,
}: {
  b: ReturnType<typeof budget>;
  sleepUa: number;
}) {
  const total = b.phases.reduce((s, x) => s + x.ms, 0);
  // A fixed 5 s axis, so a faster connection visibly shrinks.
  const px = (ms: number) => (ms / 5000) * W;
  const starts = b.phases.map((_, i) => b.phases.slice(0, i).reduce((s, x) => s + x.ms, 0));
  const charge = b.phases.reduce((s, x) => s + x.perPeriodUc, 0) + b.sleepUc;
  const parts = [
    ...b.phases.map((x, i) => ({ name: NAMES[i]!, share: x.perPeriodUc / charge })),
    { name: 'Dormindo', share: b.sleepUc / charge },
  ];
  const sleepY = yOf(sleepUa / 1000);
  return (
    <div className="m43__energia">
      <div
        className="emb__scroll"
        tabIndex={0}
        role="region"
        aria-label="Corrente ao acordar e enviar"
      >
        <svg
          className="m43__svg"
          viewBox="0 0 700 186"
          role="img"
          aria-label={`Corrente num despertar com envio: ${formatNumber(total / 1000, 1)} s acordado, com até 110 mA. Depois, sono profundo.`}
        >
          {[0, 40, 80, 120].map((ma) => (
            <g key={ma}>
              <line className="m43__grade" x1={X0} x2={X0 + W} y1={yOf(ma)} y2={yOf(ma)} />
              <text className="m43__eixo" x={X0 - 6} y={yOf(ma) + 4} textAnchor="end">
                {ma}
              </text>
            </g>
          ))}
          {[0, 1, 2, 3, 4, 5].map((s) => (
            <text key={s} className="m43__eixo" x={X0 + px(s * 1000)} y={166} textAnchor="middle">
              {s} s
            </text>
          ))}
          <text className="m43__eixo" x={X0 + 4} y={12}>
            mA
          </text>
          {b.phases.map((x, i) => (
            <rect
              key={x.name}
              className="m43__fase"
              data-fase={i}
              x={X0 + px(starts[i]!)}
              y={yOf(x.ma)}
              width={px(x.ms)}
              height={Y0 - yOf(x.ma)}
            />
          ))}
          <rect
            className="m43__fase"
            data-fase={4}
            x={X0 + px(total)}
            y={Math.min(sleepY, Y0 - 1.5)}
            width={W - px(total)}
            height={Math.max(1.5, Y0 - sleepY)}
          />
          {W - px(total) > 90 && (
            <text className="m43__eixo" x={X0 + px(total) + 8} y={Math.min(sleepY, Y0) - 8}>
              dorme até o próximo despertar
            </text>
          )}
        </svg>
      </div>
      <p className="lw__legend">Para onde vai a carga de cada medida</p>
      <div className="m43__partilha" aria-hidden="true">
        {parts.map((p, i) => (
          <span key={p.name} data-fase={i} style={{ flexGrow: Math.max(p.share, 0.002) }} />
        ))}
      </div>
      <ul className="m43__partilha-legenda">
        {parts.map((p, i) => (
          <li key={p.name}>
            <span data-fase={i} aria-hidden="true" />
            {p.name}:{' '}
            {p.share > 0 && p.share < 0.01 ? 'menos de 1' : formatNumber(p.share * 100, 0)} %
          </li>
        ))}
      </ul>
    </div>
  );
}
