/*
 * Lesson 39.1: the schematic of the sensor board next to the board itself.
 * Pick a block on either side (or in the button row) and both light up, with
 * what the firmware takes from that block. A mission mode asks the questions
 * a firmware person asks of a new schematic. Data in esquema.ts.
 */
import { useId, useState } from 'react';
import {
  BLOCOS,
  MCU,
  MISSOES,
  areaNaPlaca,
  bloco as getBloco,
  conferirMissao,
  type BlocoId,
} from './esquema';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m39.css';

const CHIP_SHEET = { x: 155, y: 40, w: 95, h: 250 };

/* Pins of the chip, one slot each along its side, in the order of the blocks. */
function slots(left: boolean): Map<string, number> {
  const pins = BLOCOS.filter((b) => b.folha[0] < 200 === left).flatMap((b) => b.pinos);
  const top = CHIP_SHEET.y + 40;
  const step = (CHIP_SHEET.h - 50) / Math.max(1, pins.length - 1);
  return new Map(pins.map((p, i) => [p, top + i * step]));
}
const SLOTS_LEFT = slots(true);
const SLOTS_RIGHT = slots(false);

export default function EsquemaEPlaca() {
  const titleId = useId();
  const [sel, setSel] = useState<BlocoId | null>(null);
  const [missao, setMissao] = useState(0);
  const [resposta, setResposta] = useState<null | { bloco: BlocoId; certo: boolean }>(null);

  const escolher = (id: BlocoId) => {
    setSel(id);
    if (missao < MISSOES.length) setResposta({ bloco: id, certo: conferirMissao(missao, id) });
  };
  const proxima = () => {
    setMissao((m) => m + 1);
    setResposta(null);
  };

  const b = sel ? getBloco(sel) : null;
  const m = MISSOES[missao];

  /* Mouse and touch shortcut on the drawings; the button row below is the
     accessible control, so the drawings stay a single image for screen readers. */
  const blockProps = (id: BlocoId) => ({
    className: 'm39-block',
    'data-ativo': sel === id,
    onClick: () => escolher(id),
  });

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 className="lw__title" id={titleId}>
          O esquema e a placa, bloco por bloco
        </h3>
        <p className="lw__lead">
          A placa do sensor, que acompanha o módulo inteiro. Toque num bloco do esquema ou da placa:
          os dois lados se acendem e aparece o que o firmware precisa tirar dali.
        </p>
      </div>
      <div className="lw__body">
        <div className="m39-views">
          <figure className="m39-view">
            <figcaption>Esquema (folha única, em blocos)</figcaption>
            <svg
              viewBox="0 0 400 300"
              role="img"
              aria-label="Esquema da placa do sensor em seis blocos em volta do microcontrolador U1: alimentação, reset, clock, boot, depuração e periféricos"
            >
              <rect width="400" height="300" className="m39-sheet" />
              <rect
                x={CHIP_SHEET.x}
                y={CHIP_SHEET.y}
                width={CHIP_SHEET.w}
                height={CHIP_SHEET.h}
                className="m39-sheet__box"
              />
              <text x={202} y={56} textAnchor="middle" className="m39-sheet__text">
                U1
              </text>
              <text x={202} y={67} textAnchor="middle" className="m39-sheet__muted">
                Cortex-M4
              </text>
              {BLOCOS.map((bl) => {
                const [x, y, w, h] = bl.folha;
                const left = x < 200;
                const edge = left ? x + w : x;
                const chipEdge = left ? CHIP_SHEET.x : CHIP_SHEET.x + CHIP_SHEET.w;
                return (
                  <g key={bl.id} {...blockProps(bl.id)} data-bloco={bl.id}>
                    <rect x={x} y={y} width={w} height={h} rx="4" className="m39-sheet__box" />
                    <rect
                      x={x - 2}
                      y={y - 2}
                      width={w + 4}
                      height={h + 4}
                      rx="5"
                      className="m39-block__hit"
                    />
                    <text x={x + 5} y={y + 12} className="m39-sheet__text" fontWeight={700}>
                      {bl.nome}
                    </text>
                    {bl.linhas.map((l, i) => (
                      <text key={i} x={x + 5} y={y + 25 + i * 11} className="m39-sheet__muted">
                        {l}
                      </text>
                    ))}
                    {bl.pinos.map((p, i) => {
                      const py = (left ? SLOTS_LEFT : SLOTS_RIGHT).get(p) ?? y;
                      const by = Math.min(y + h - 6, y + 20 + i * 10);
                      return (
                        <g key={p}>
                          <path
                            d={`M${edge} ${by} L${(edge + chipEdge) / 2} ${by} L${(edge + chipEdge) / 2} ${py} L${chipEdge} ${py}`}
                            className="m39-sheet__wire"
                          />
                          <text
                            x={left ? chipEdge + 3 : chipEdge - 3}
                            y={py + 3}
                            textAnchor={left ? 'start' : 'end'}
                            className="m39-sheet__muted"
                          >
                            {p.split(' ')[0]}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </svg>
          </figure>
          <figure className="m39-view">
            <figcaption>Placa, vista de cima (50 × 35 mm)</figcaption>
            <svg
              viewBox="0 0 400 280"
              role="img"
              aria-label="Placa do sensor vista de cima, com o microcontrolador U1 no centro e as peças de cada bloco em volta"
            >
              <rect x="4" y="4" width="392" height="272" rx="12" className="m39-pcb" />
              <rect
                x={MCU[0]}
                y={MCU[1]}
                width={MCU[2]}
                height={MCU[3]}
                className="m39-pcb__part"
              />
              {Array.from({ length: 12 }, (_, i) => (
                <g key={i}>
                  <rect
                    x={MCU[0] + 5 + i * 5}
                    y={MCU[1] - 5}
                    width="2.5"
                    height="5"
                    className="m39-pcb__pad"
                  />
                  <rect
                    x={MCU[0] + 5 + i * 5}
                    y={MCU[1] + MCU[3]}
                    width="2.5"
                    height="5"
                    className="m39-pcb__pad"
                  />
                  <rect
                    x={MCU[0] - 5}
                    y={MCU[1] + 5 + i * 5}
                    width="5"
                    height="2.5"
                    className="m39-pcb__pad"
                  />
                  <rect
                    x={MCU[0] + MCU[2]}
                    y={MCU[1] + 5 + i * 5}
                    width="5"
                    height="2.5"
                    className="m39-pcb__pad"
                  />
                </g>
              ))}
              <text
                x={MCU[0] + MCU[2] / 2}
                y={MCU[1] + MCU[3] / 2 + 3}
                textAnchor="middle"
                className="m39-pcb__silk"
              >
                U1
              </text>
              {BLOCOS.map((bl) => {
                const [x, y, w, h] = areaNaPlaca(bl);
                return (
                  <g key={bl.id} {...blockProps(bl.id)} data-bloco-placa={bl.id}>
                    {bl.pecas.map((p) => (
                      <g key={p.ref}>
                        <rect
                          x={p.at[0]}
                          y={p.at[1]}
                          width={p.at[2]}
                          height={p.at[3]}
                          rx={p.pads === 0 ? 3 : 1}
                          className="m39-pcb__part"
                        />
                        {(p.pads ?? 2) === 2 && (
                          <>
                            <rect
                              x={p.at[0]}
                              y={p.at[1]}
                              width="3"
                              height={p.at[3]}
                              className="m39-pcb__pad"
                            />
                            <rect
                              x={p.at[0] + p.at[2] - 3}
                              y={p.at[1]}
                              width="3"
                              height={p.at[3]}
                              className="m39-pcb__pad"
                            />
                          </>
                        )}
                        <text x={p.at[0]} y={p.at[1] - 2} className="m39-pcb__silk">
                          {p.ref}
                        </text>
                      </g>
                    ))}
                    <rect
                      x={x}
                      y={y - 8}
                      width={w}
                      height={h + 8}
                      rx="5"
                      className="m39-block__hit"
                    />
                  </g>
                );
              })}
            </svg>
          </figure>
        </div>

        <div className="m39-chips" role="group" aria-label="Blocos">
          {BLOCOS.map((bl) => (
            <button
              key={bl.id}
              type="button"
              className="lw__btn"
              aria-pressed={sel === bl.id}
              onClick={() => escolher(bl.id)}
            >
              {bl.nome}
            </button>
          ))}
        </div>

        {b ? (
          <div className="lw__output" aria-live="polite" data-selecionado={b.id}>
            <p className="lw__value-label">{b.nome}</p>
            <p className="emb__mono" style={{ fontSize: '0.875rem' }}>
              Pinos do microcontrolador: {b.pinos.join(', ')}
            </p>
            <ul style={{ display: 'grid', gap: '0.35rem' }}>
              {b.firmware.map((f) => (
                <li key={f} className="lw__note" style={{ color: 'var(--fg)' }}>
                  • {f}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="lw__note">Nenhum bloco escolhido ainda.</p>
        )}

        <div className="lw__output">
          <p className="lw__value-label">
            Perguntas do firmware {Math.min(missao + 1, MISSOES.length)} de {MISSOES.length}
          </p>
          {m ? (
            <>
              <p>
                <strong>{m.pergunta}</strong> Toque no bloco que responde.
              </p>
              {resposta && (
                <p
                  className={`lw__status ${resposta.certo ? 'lw__status--ok' : 'lw__status--warn'}`}
                  aria-live="polite"
                  data-missao={resposta.certo ? 'certo' : 'errado'}
                >
                  <span className="lw__status-dot" aria-hidden="true" />
                  {resposta.certo
                    ? `Isso. ${m.resposta}`
                    : `Ainda não: o bloco ${getBloco(resposta.bloco).nome} não responde isso. Tente outro.`}
                </p>
              )}
              {resposta?.certo && (
                <button type="button" className="lw__btn lw__btn--primary" onClick={proxima}>
                  Próxima pergunta
                </button>
              )}
            </>
          ) : (
            <p className="lw__status lw__status--ok" data-missao="fim">
              <span className="lw__status-dot" aria-hidden="true" />
              Pronto: você tirou do esquema tudo que o primeiro firmware desta placa precisa.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
