/*
 * Lesson 50.6: one EtherCAT frame going through every node and coming back,
 * step by step, with the working counter, and the cycle time compared with
 * one request and one response per device.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  bytesDoQuadro,
  cicloEthercat,
  cicloPorAparelho,
  nos,
  percurso,
  type NoEcat,
  type Passo,
} from './ethercat';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m50.css';

export default function CicloEthercat() {
  const titleId = useId();
  const [n, setN] = useState(6);
  const [bytes, setBytes] = useState(4);
  const [desligado, setDesligado] = useState(-1);
  const [passo, setPasso] = useState(0);
  const lista = useMemo(() => nos(n, bytes), [n, bytes]);
  const passos = useMemo(
    () => percurso(lista, desligado >= 0 ? desligado : undefined),
    [lista, desligado],
  );
  const p = passos[Math.min(passo, passos.length - 1)]!;
  const ec = cicloEthercat(lista);
  const pa = cicloPorAparelho(lista);
  const fim = passo >= passos.length - 1;
  const reset = () => setPasso(0);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">EtherCAT</p>
        <h3 className="lw__title" id={titleId}>
          Um quadro para todos
        </h3>
        <p className="lw__lead">
          Em vez de perguntar a cada aparelho, o mestre manda um quadro só, que atravessa todos os
          nós e volta. Avance passo a passo.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__range">
            <span className="lw__range-head">
              <span>Nós na linha</span>
              <strong>{n}</strong>
            </span>
            <input
              type="range"
              min={2}
              max={16}
              value={n}
              onChange={(e) => {
                setN(Number(e.target.value));
                setDesligado(-1);
                reset();
              }}
            />
          </label>
          <label className="lw__field">
            <span className="lw__legend">Bytes de saída e de entrada por nó</span>
            <select
              value={bytes}
              onChange={(e) => {
                setBytes(Number(e.target.value));
                reset();
              }}
            >
              {[2, 4, 16, 32].map((b) => (
                <option key={b} value={b}>
                  {b} + {b}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Cabo desligado</span>
            <select
              value={desligado}
              onChange={(e) => {
                setDesligado(Number(e.target.value));
                reset();
              }}
            >
              <option value={-1}>Nenhum</option>
              {lista.slice(1).map((x, i) => (
                <option key={x.nome} value={i + 1}>
                  Antes do nó {i + 2}
                </option>
              ))}
            </select>
          </label>
        </div>
        <Linha lista={lista} passo={p} desligado={desligado} />
        <div className="m50__quadro" role="list" aria-label="Dados no quadro">
          <span className="m50__quadro-fixo" role="listitem">
            Cabeçalho
          </span>
          {lista.map((x, i) => (
            <span
              key={x.nome}
              role="listitem"
              className={p.trocou[i] ? 'm50__quadro-feito' : undefined}
              aria-label={`${x.nome}: ${p.trocou[i] ? 'dados trocados' : 'ainda sem as entradas'}`}
            >
              {i + 1}
            </span>
          ))}
          <span className="m50__quadro-fixo" role="listitem">
            WKC {p.wkc}
          </span>
        </div>
        <p className="lw__note" aria-live="polite" data-passo={passo}>
          {p.texto}
        </p>
        <div className="emb__tabs">
          <button
            type="button"
            className="lw__btn"
            disabled={passo === 0}
            onClick={() => setPasso((x) => x - 1)}
          >
            Voltar
          </button>
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={fim}
            onClick={() => setPasso((x) => x + 1)}
          >
            Avançar o quadro
          </button>
          <button type="button" className="lw__btn" onClick={reset}>
            Recomeçar
          </button>
        </div>
        <div className="emb__tiles">
          <p className={`emb__tile ${fim && p.wkc !== 3 * n ? 'emb__tile--danger' : ''}`}>
            <span>Working counter (WKC)</span>
            <strong data-wkc>
              {p.wkc} de {3 * n}
            </strong>
          </p>
          <p className="emb__tile">
            <span>Quadro na linha</span>
            <strong>{bytesDoQuadro(lista)} bytes</strong>
          </p>
          <p className="emb__tile emb__tile--ok">
            <span>Ciclo EtherCAT</span>
            <strong data-ciclo-ecat>{formatNumber(ec, 1)} µs</strong>
          </p>
          <p className="emb__tile">
            <span>Perguntando a um por vez</span>
            <strong>{formatNumber(pa / 1000, 2)} ms</strong>
          </p>
        </div>
        <p className="emb__legend">
          <span>100 Mbit/s: 80 ns por byte</span>
          <span>Atraso de cada nó: cerca de 1 µs (ilustrativo)</span>
          <span>
            Um por vez: pedido e resposta mínimos e 200 µs de pilha TCP/IP em cada aparelho
            (ilustrativo)
          </span>
        </p>
      </div>
    </section>
  );
}

const W = 640;
const IDA = 62;
const VOLTA = 96;
const MESTRE = 42;

/** The line of nodes: one pair of the cable going, the other coming back. */
function Linha({
  lista,
  passo,
  desligado,
}: {
  lista: readonly NoEcat[];
  passo: Passo;
  desligado: number;
}) {
  const n = lista.length;
  const dx = (W - 96) / n;
  const x = (i: number) => 88 + dx * (i + 0.5);
  const w = Math.min(58, dx - 7);
  const fim = desligado >= 0 ? desligado - 1 : n - 1;
  const largo = Math.min(30, dx * 0.8);
  const naPonta = passo.onde < 0 || passo.onde === n;
  const px = naPonta ? MESTRE + 46 : x(passo.onde);
  const py = passo.volta ? VOLTA : IDA;
  const curto = ['Servo', 'Entradas', 'Saídas', 'Analóg.'];
  return (
    <svg
      className="m50__ecat"
      viewBox={`0 0 ${W} 150`}
      role="img"
      aria-label={`Linha com o mestre e ${n} nós. ${passo.texto}`}
    >
      <path
        className="m50__ecat-cabo"
        d={`M${MESTRE} ${IDA}H${x(fim)}M${x(fim)} ${VOLTA}H${MESTRE}`}
      />
      {desligado >= 0 && (
        <g>
          <path
            className="m50__ecat-cabo m50__ecat-morto"
            strokeDasharray="4 5"
            d={`M${x(fim) + dx / 2} ${IDA}H${x(n - 1)}M${x(fim) + dx / 2} ${VOLTA}H${x(n - 1)}`}
          />
          <path className="m50__ecat-corte" d={`M${x(fim) + dx / 2 - 6} 20l12 12m0 -12l-12 12`} />
        </g>
      )}
      <rect className="m50__ecat-no" x={8} y={40} width={68} height={78} rx={8} />
      <text x={MESTRE} y={76}>
        Mestre
      </text>
      <text x={MESTRE} y={92} className="m50__ecat-sub">
        CLP
      </text>
      {lista.map((no, i) => {
        const morto = desligado >= 0 && i >= desligado;
        return (
          <g key={no.nome} className={morto ? 'm50__ecat-morto' : undefined}>
            <rect
              className={[
                'm50__ecat-no',
                passo.trocou[i] ? 'm50__ecat-no--feito' : '',
                passo.onde === i ? 'm50__ecat-no--aqui' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              x={x(i) - w / 2}
              y={40}
              width={w}
              height={78}
              rx={6}
            />
            <path
              className="m50__ecat-cabo"
              d={
                i === fim
                  ? `M${x(i) - w / 2} ${IDA}H${x(i) + w / 4}V${VOLTA}H${x(i) - w / 2}`
                  : `M${x(i) - w / 2} ${IDA}h${w}M${x(i) - w / 2} ${VOLTA}h${w}`
              }
            />
            <text x={x(i)} y={33}>
              {i + 1}
            </text>
            {n <= 9 && (
              <text x={x(i)} y={136} className="m50__ecat-sub">
                {curto[i % 4]}
              </text>
            )}
          </g>
        );
      })}
      <g
        className="m50__ecat-trem"
        style={{ transform: `translate(${px}px, ${py}px)` }}
        aria-hidden="true"
      >
        <rect x={-largo / 2} y={-7} width={largo} height={14} rx={4} />
      </g>
    </svg>
  );
}
