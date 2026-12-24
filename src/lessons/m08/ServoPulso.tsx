/*
 * Lesson 8.5: a hobby servo and its signal. A pulse every 20 ms (50 Hz);
 * its width, from 1 to 2 ms, says the angle, from 0° to 180°. The horn turns
 * to the new angle at the servo's top speed. Logic in passo-servo.ts.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { formatNumber } from '../m00/formato';
import Viewer from '../../three/core/Viewer';
import { usePrefersReducedMotion } from './reduced-motion';
import { SERVO, servoAngle, servoDuty, servoMove } from './passo-servo';
import '../m00/widget.css';
import './passo-servo.css';

/* Signal (viewBox 0 0 360 150): two periods, 40 ms. */
const SX0 = 24;
const SX1 = 344;
const HIGH = 36;
const LOW = 104;
const sx = (ms: number) => SX0 + (ms / (2 * SERVO.period)) * (SX1 - SX0);

export default function ServoPulso({ poster }: { poster?: string }) {
  const id = useId();
  const [pulse, setPulse] = useState(1.5);
  const [horn, setHorn] = useState(servoAngle(1.5));
  const hornRef = useRef(horn);
  const raf = useRef(0);
  const target = servoAngle(pulse);
  const reduced = usePrefersReducedMotion();
  const shown = reduced ? target : horn;

  useEffect(() => {
    cancelAnimationFrame(raf.current);
    if (reduced) {
      hornRef.current = target;
      return;
    }
    let last: number | undefined;
    const tick = (time: number) => {
      const dt = last === undefined ? 0 : Math.min(0.05, (time - last) / 1000);
      last = time;
      const next = servoMove(hornRef.current, target, dt);
      hornRef.current = next;
      setHorn(next);
      if (next !== target) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, reduced]);

  const wave = [0, SERVO.period]
    .map((t0) => `H${sx(t0).toFixed(1)}V${HIGH}H${sx(t0 + pulse).toFixed(1)}V${LOW}`)
    .join('');
  const path = `M${SX0} ${LOW}${wave}H${SX1}`;
  const ms = `${formatNumber(pulse, 2)} ms`;

  return (
    <section className="lw servo" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          O pulso que diz o ângulo
        </h3>
        <p className="lw__lead">
          Mude a largura do pulso e veja o braço do servo ir para o ângulo pedido. O pulso se repete
          a cada 20 ms; só a largura dele muda.
        </p>
      </header>

      <div className="lw__body servo__body">
        <div className="servo__views">
          <Viewer
            part="servo-dial"
            props={{ angle: shown }}
            height={320}
            label="Micro servo com escala de ângulo"
            description={`Servo visto de cima, com o braço a ${formatNumber(shown, 0)}°. 0° fica à direita, 90° para o fundo e 180° à esquerda.`}
            poster={poster}
          />

          <svg
            className="servo__signal"
            viewBox="0 0 360 150"
            role="img"
            aria-label={`Sinal de controle: pulsos de 5 V com ${ms} de largura, um a cada 20 ms.`}
          >
            <line x1={SX0} x2={SX1} y1={LOW} y2={LOW} className="servo__axis" />
            <path d={path} className="servo__wave" />
            <text x={SX0 - 4} y={HIGH + 4} className="servo__tick-t servo__tick-t--end">
              5 V
            </text>
            <text x={SX0 - 4} y={LOW + 4} className="servo__tick-t servo__tick-t--end">
              0
            </text>
            <path
              d={`M${sx(0)} 122 H${sx(SERVO.period)} M${sx(0)} 116 V128 M${sx(SERVO.period)} 116 V128`}
              className="servo__dim"
            />
            <text x={(sx(0) + sx(SERVO.period)) / 2} y={142} className="servo__tick-t">
              20 ms (50 Hz)
            </text>
            <text x={sx(pulse / 2)} y={HIGH - 8} className="servo__pulse-t">
              {ms}
            </text>
          </svg>
        </div>

        <div className="servo__side">
          <label className="lw__range">
            <span className="lw__range-head">
              <span>Largura do pulso</span>
              <strong className="num">{ms}</strong>
            </span>
            <input
              type="range"
              min={SERVO.minPulse}
              max={SERVO.maxPulse}
              step={0.05}
              value={pulse}
              aria-valuetext={`${ms}, ângulo de ${formatNumber(target, 0)} graus`}
              onChange={(e) => setPulse(Number(e.target.value))}
            />
          </label>

          <div className="lw__output" aria-live="polite">
            <div>
              <p className="lw__value-label">Ângulo pedido</p>
              <p className="lw__value" data-servo-angulo>
                {formatNumber(target, 0)}°
              </p>
            </div>
            <p className="lw__note">
              Ciclo de trabalho de {formatNumber(servoDuty(pulse) * 100, 1)} %. O servo compara o
              pulso com o potenciômetro do eixo e gira o motor até os dois concordarem; se alguém
              força o braço, ele força de volta.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
