/*
 * Lesson 32.9: anomaly detection on a pump motor. Choose a condition and its
 * severity, or feed the motor from an inverter at another frequency; see the
 * spectrum and the distance from normal the detector computes.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  ALARM,
  ATTENTION,
  BAND_EDGES,
  CONDITIONS,
  F_MAX,
  anomalyScore,
  bandEnergies,
  rotation,
  spectrum,
  trainDetector,
  verdict,
  type ConditionId,
} from './vibracao';
import '../m00/widget.css';
import './m32.css';

const W = 480;
const H = 200;
const SUPPLY = [45, 50, 55, 60];

export default function VibracaoDoMotor() {
  const titleId = useId();
  const [condition, setCondition] = useState<ConditionId>('normal');
  const [severity, setSeverity] = useState(0.5);
  const [supplyHz, setSupply] = useState(60);
  const [wide, setWide] = useState(false);
  const detector = useMemo(() => trainDetector(wide ? SUPPLY : [60]), [wide]);
  const sp = spectrum({
    condition,
    severity: condition === 'normal' ? 0 : severity,
    supplyHz,
    seed: 9,
  });
  const score = anomalyScore(detector, bandEnergies(sp));
  const v = verdict(score);
  const max = Math.max(0.12, ...sp.a);
  const sx = (f: number) => 30 + (f / F_MAX) * (W - 40);
  const sy = (a: number) => H - 24 - (a / max) * (H - 44);
  const fr = rotation(supplyHz);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Manutenção preditiva</p>
        <h3 className="lw__title" id={titleId}>
          O motor da bomba está diferente?
        </h3>
        <p className="lw__lead">
          Um acelerômetro na carcaça mede a vibração. O detector só conhece o motor bom: ele mede
          quanto cada faixa do espectro se afasta do que aprendeu.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Condição do motor</span>
            <select value={condition} onChange={(e) => setCondition(e.target.value as ConditionId)}>
              {CONDITIONS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Gravidade do defeito</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={severity}
              disabled={condition === 'normal'}
              onChange={(e) => setSeverity(Number(e.target.value))}
            />
            <output>{formatNumber(severity * 100, 0)} %</output>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Frequência do inversor</span>
            <select value={supplyHz} onChange={(e) => setSupply(Number(e.target.value))}>
              {SUPPLY.map((s) => (
                <option key={s} value={s}>
                  {s} Hz ({formatNumber(rotation(s) * 60, 0)} rpm)
                </option>
              ))}
            </select>
          </label>
          <label className="lw__check">
            <input type="checkbox" checked={wide} onChange={(e) => setWide(e.target.checked)} />
            Treinar com o motor bom em todas as velocidades
          </label>
        </div>
        <svg
          className="m32__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Espectro de vibração até ${F_MAX} Hz, com o motor girando a ${formatNumber(fr, 1)} Hz.`}
        >
          {BAND_EDGES.map((f) => (
            <line key={f} x1={sx(f)} x2={sx(f)} y1={16} y2={H - 24} className="m32__grade" />
          ))}
          <polyline
            className="m32__curva"
            points={sp.f.map((f, i) => `${sx(f).toFixed(1)},${sy(sp.a[i]!).toFixed(1)}`).join(' ')}
          />
          {[1, 2, 3].map((k) => (
            <text key={k} x={sx(k * fr)} y={12} textAnchor="middle">
              {k}×
            </text>
          ))}
          {[0, 100, 200, 300, 400, 500].map((f) => (
            <text key={f} x={sx(f)} y={H - 8} textAnchor="middle">
              {f}
            </text>
          ))}
          <text x={W - 10} y={H - 8} textAnchor="end">
            Hz
          </text>
        </svg>
        <div className="m32__barras">
          <div className="m32__barra">
            <span>Distância do normal</span>
            <span className="m32__barra-trilho" aria-hidden="true">
              <span
                style={{
                  width: `${Math.min(score / (2 * ALARM), 1) * 100}%`,
                  background: v === 'alarme' ? '#ff6a4a' : v === 'atencao' ? '#ffb84a' : undefined,
                }}
              />
            </span>
            <strong data-distancia>{formatNumber(score, 1)}</strong>
          </div>
        </div>
        <p className="lw__note">
          Atenção a partir de {ATTENTION}; alarme a partir de {ALARM} (desvios-padrão, em média, de
          cada faixa).
        </p>
        <div role="status" data-veredito={v}>
          {v === 'alarme' ? (
            <p className="lw__status lw__status--danger">
              <strong>Alarme.</strong> A vibração está muito longe do normal. Programe a parada e
              chame a manutenção para descobrir a causa.
            </p>
          ) : v === 'atencao' ? (
            <p className="lw__status lw__status--warn">
              <strong>Atenção.</strong>{' '}
              {condition === 'normal'
                ? 'O motor está bom, mas o detector nunca viu esta velocidade: é um alarme falso.'
                : 'Algo mudou. Vale acompanhar mais de perto.'}
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              <strong>Normal.</strong>{' '}
              {condition === 'normal'
                ? 'O espectro está dentro do que o detector aprendeu.'
                : 'O defeito ainda está pequeno demais para se destacar.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
