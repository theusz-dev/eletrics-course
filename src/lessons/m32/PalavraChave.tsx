/*
 * Lesson 32.6: keyword spotting. See the spectrogram the model reads for each
 * sound, and set the confidence threshold: false activations per hour of TV
 * against the times the word is said and nothing happens.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { BANDS, CLIPS, CLIP_SCORE, FRAMES, spectrogram, tradeoff, type ClipId } from './palavra';
import '../m00/widget.css';
import './m32.css';

const W = 480;
const H = 200;
const L = 30;
const cw = (W - L - 6) / FRAMES;
const ch = (H - 24) / BANDS;

/** Dark blue → green → yellow. */
function color(v: number) {
  const r = Math.round(20 + 235 * Math.max(0, v - 0.5) * 2);
  const g = Math.round(30 + 200 * Math.min(1, v * 1.4));
  const b = Math.round(70 * (1 - v));
  return `rgb(${r} ${g} ${b})`;
}

export default function PalavraChave() {
  const titleId = useId();
  const [clip, setClip] = useState<ClipId>('liga');
  const [threshold, setThreshold] = useState(0.5);
  const [confirm, setConfirm] = useState(false);
  const spec = useMemo(() => spectrogram(clip), [clip]);
  const t = tradeoff(threshold, confirm ? 2 : 1);
  const score = CLIP_SCORE[clip];
  const fires = score > threshold;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Palavra de comando</p>
        <h3 className="lw__title" id={titleId}>
          Acenda a luz só quando alguém disser &quot;liga&quot;
        </h3>
        <p className="lw__lead">
          Em cima, o espectrograma de 1 s que o modelo lê: o tempo na horizontal, as frequências na
          vertical (graves embaixo) e a energia na cor. Embaixo, o limiar de confiança.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Som</legend>
          <div className="lw__choices">
            {CLIPS.map((c) => (
              <label key={c.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-clip`}
                  checked={clip === c.id}
                  onChange={() => setClip(c.id)}
                />
                {c.label}
              </label>
            ))}
          </div>
        </fieldset>
        <svg
          className="m32__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Espectrograma de ${CLIPS.find((c) => c.id === clip)!.label}: ${FRAMES} quadros de ${BANDS} faixas de frequência.`}
        >
          {spec.map((row, f) =>
            row.map((v, b) => (
              <rect
                key={`${f}-${b}`}
                x={L + f * cw}
                y={H - 20 - (b + 1) * ch}
                width={cw + 0.4}
                height={ch + 0.4}
                fill={color(v)}
              />
            )),
          )}
          <text x={4} y={14}>
            agudo
          </text>
          <text x={4} y={H - 22}>
            grave
          </text>
          <text x={L} y={H - 5}>
            0
          </text>
          <text x={W - 6} y={H - 5} textAnchor="end">
            1 s
          </text>
        </svg>
        <div className="m32__barras">
          <div className="m32__barra">
            <span>Confiança em &quot;liga&quot;</span>
            <span className="m32__barra-trilho" aria-hidden="true">
              <span
                style={{ width: `${score * 100}%`, background: fires ? '#48d17a' : '#8ab4ff' }}
              />
            </span>
            <strong data-confianca>{formatNumber(score, 2)}</strong>
          </div>
        </div>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__group">
            <span className="lw__legend">Limiar de confiança</span>
            <input
              type="range"
              min={0.3}
              max={0.99}
              step={0.01}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
            />
            <output>{formatNumber(threshold, 2)}</output>
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={confirm}
              onChange={(e) => setConfirm(e.target.checked)}
            />
            Exigir duas janelas seguidas
          </label>
        </div>
        <div className="m32__numeros">
          <p className="m32__numero">
            <span>Ativações falsas em 1 h de TV</span>
            <strong data-falsas>{t.falsePerHour}</strong>
          </p>
          <p className="m32__numero">
            <span>&quot;Liga&quot; sem resposta</span>
            <strong data-perdidas>{formatNumber(t.missed * 100, 1)} %</strong>
          </p>
        </div>
        <div role="status">
          {t.falsePerHour > 5 ? (
            <p className="lw__status lw__status--danger">
              <strong>A luz vai acender sozinha.</strong> {t.falsePerHour} vezes por hora com a TV
              ligada. Suba o limiar ou exija confirmação.
            </p>
          ) : t.missed > 0.2 ? (
            <p className="lw__status lw__status--warn">
              <strong>Exigente demais.</strong> Em {formatNumber(t.missed * 100, 0)} % das vezes a
              pessoa fala e nada acontece: ela vai repetir mais alto e desistir.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              <strong>Bom equilíbrio.</strong> {t.falsePerHour} ativações falsas por hora de TV e{' '}
              {formatNumber(t.missed * 100, 0)} % de pedidos perdidos.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
