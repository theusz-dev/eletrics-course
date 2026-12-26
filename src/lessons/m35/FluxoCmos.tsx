/*
 * Lesson 35.6: the cross-section of a CMOS inverter after each step of the
 * process. Left: the N-channel transistor in the P substrate; right: the
 * P-channel transistor in the N well.
 */
import { useId, useState } from 'react';
import { STEPS, masksUntil } from './fluxo-cmos';
import '../m00/widget.css';
import './m35.css';

const W = 480;
const H = 220;
const SURF = 140; // y of the silicon surface
const C = {
  p: '#d9837a',
  n: '#5f8fe0',
  nPlus: '#2f5fc0',
  pPlus: '#b8443a',
  ox: '#e8eef2',
  poly: '#8e8a86',
  sil: '#4a4038',
  w: '#9ea4ab',
  cu: '#d08a5a',
};

/** Each transistor: x of its active area and of its gate. */
const DEVICES = [
  { x0: 50, x1: 210, gate: 130, sd: C.nPlus },
  { x0: 270, x1: 430, gate: 350, sd: C.pPlus },
];

export default function FluxoCmos() {
  const titleId = useId();
  const [i, setI] = useState(0);
  const step = STEPS[i]!;
  const at = (id: string) => i >= STEPS.findIndex((s) => s.id === id);
  const masks = masksUntil(i);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Processo CMOS</p>
        <h3 className="lw__title" id={titleId}>
          Construa um inversor, camada por camada
        </h3>
        <p className="lw__lead">
          Avance as etapas e acompanhe o corte do chip: o transistor de canal N à esquerda, o de
          canal P à direita.
        </p>
      </div>
      <div className="lw__body">
        <div className="m35__passos">
          <button type="button" className="lw__btn" disabled={i === 0} onClick={() => setI(i - 1)}>
            Etapa anterior
          </button>
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={i === STEPS.length - 1}
            onClick={() => setI(i + 1)}
          >
            Próxima etapa
          </button>
          <span data-etapa={step.id}>
            Etapa {i + 1} de {STEPS.length}
          </span>
        </div>
        <svg
          className="m35__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Corte do inversor CMOS depois da etapa ${i + 1}: ${step.title}.`}
        >
          <rect x={20} y={SURF} width={W - 40} height={H - SURF - 10} fill={C.p} />
          {at('poco') && <rect x={250} y={SURF} width={200} height={50} fill={C.n} />}
          {at('isolamento') &&
            [20, 210, 430].map((x) => (
              <rect
                key={x}
                x={x}
                y={SURF}
                width={x === 20 || x === 430 ? 30 : 60}
                height={22}
                fill={C.ox}
              />
            ))}
          {DEVICES.map((d) => (
            <g key={d.gate}>
              {at('oxido') && (
                <rect
                  x={at('porta') ? d.gate - 15 : d.x0}
                  y={SURF - 3}
                  width={at('porta') ? 30 : d.x1 - d.x0}
                  height={3}
                  fill="#ffffff"
                />
              )}
              {at('porta') && (
                <rect x={d.gate - 15} y={SURF - 28} width={30} height={25} fill={C.poly} />
              )}
              {((d.sd === C.nPlus && at('n-mais')) || (d.sd === C.pPlus && at('p-mais'))) &&
                [d.x0, d.gate + 15].map((x) => (
                  <rect key={x} x={x} y={SURF} width={d.gate - 15 - d.x0} height={14} fill={d.sd} />
                ))}
              {at('siliceto') &&
                [d.x0 + 8, d.gate + 23].map((x) => (
                  <rect
                    key={x}
                    x={x}
                    y={SURF - 2}
                    width={d.gate - 31 - d.x0}
                    height={3}
                    fill={C.sil}
                  />
                ))}
            </g>
          ))}
          {at('contatos') && (
            <>
              <rect x={20} y={SURF - 70} width={W - 40} height={67} fill={C.ox} opacity={0.35} />
              {DEVICES.flatMap((d) => [d.x0 + 40, d.gate + 55]).map((x) => (
                <rect key={x} x={x - 5} y={SURF - 70} width={10} height={68} fill={C.w} />
              ))}
            </>
          )}
          {at('metal') && (
            <>
              {/* GND, OUT (both drains), VDD. */}
              <rect x={70} y={SURF - 84} width={40} height={14} fill={C.cu} />
              <rect x={175} y={SURF - 84} width={145} height={14} fill={C.cu} />
              <rect x={390} y={SURF - 84} width={40} height={14} fill={C.cu} />
              <text x={90} y={SURF - 90} textAnchor="middle">
                terra
              </text>
              <text x={247} y={SURF - 90} textAnchor="middle">
                saída
              </text>
              <text x={410} y={SURF - 90} textAnchor="middle">
                3,3 V
              </text>
            </>
          )}
          <text x={130} y={H - 16} textAnchor="middle">
            canal N (substrato P)
          </text>
          <text x={350} y={H - 16} textAnchor="middle">
            canal P (poço N)
          </text>
        </svg>
        <div className="m35__card" aria-live="polite">
          <p>
            <strong>{step.title}.</strong> {step.text}
          </p>
          <p>
            Máscaras usadas até aqui: <strong data-mascaras>{masks.length}</strong>
            {masks.length > 0 && ` (${masks.join(', ')})`}.
          </p>
        </div>
      </div>
    </section>
  );
}
