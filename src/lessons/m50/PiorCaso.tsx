/*
 * Lesson 50.1: 1.000 requests answered by two firmware designs. The average
 * looks fine in both; the worst case decides whether the master times out.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { estatisticas, histograma, temposDeResposta, type Arquitetura } from './piramide';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m50.css';

const OPCOES: { id: Arquitetura; label: string }[] = [
  { id: 'laco', label: 'Responde no laço principal (que às vezes grava log na flash)' },
  {
    id: 'eventos',
    label: 'Responde assim que o quadro termina (interrupção + máquina de estados)',
  },
];

const LARGURA = 5;

export default function PiorCaso() {
  const titleId = useId();
  const [arq, setArq] = useState<Arquitetura>('laco');
  const [prazo, setPrazo] = useState(20);
  const ts = useMemo(() => temposDeResposta(arq), [arq]);
  const e = estatisticas(ts, prazo);
  const h = histograma(ts, LARGURA);
  const max = Math.max(...h);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Determinismo</p>
        <h3 className="lw__title" id={titleId}>
          A média engana, o pior caso manda
        </h3>
        <p className="lw__lead">
          O CLP fez 1.000 perguntas ao mesmo aparelho. Cada barra conta quantas respostas levaram
          aquele tempo. Tudo o que passa do prazo o CLP trata como falha de comunicação.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Firmware</legend>
          <div className="lw__choices lw__choices--stack">
            {OPCOES.map((o) => (
              <label key={o.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-arq`}
                  checked={arq === o.id}
                  onChange={() => setArq(o.id)}
                />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="lw__range">
          <span className="lw__range-head">
            <span>Tempo limite do CLP</span>
            <strong>{prazo} ms</strong>
          </span>
          <input
            type="range"
            min={5}
            max={60}
            step={5}
            value={prazo}
            onChange={(ev) => setPrazo(Number(ev.target.value))}
          />
        </label>
        <div>
          <div
            className="m50__hist"
            role="img"
            aria-label={`Histograma dos tempos de resposta; ${e.atrasados} de 1.000 passaram do prazo`}
          >
            {h.map((c, i) => (
              <span
                key={i}
                className={i * LARGURA >= prazo ? 'm50__hist--tarde' : undefined}
                style={{
                  height: `${c === 0 ? 0 : Math.max(3, (100 * Math.sqrt(c)) / Math.sqrt(max))}%`,
                }}
                title={`${c} respostas entre ${i * LARGURA} e ${(i + 1) * LARGURA} ms`}
              />
            ))}
          </div>
          <div className="m50__hist-eixo" aria-hidden="true">
            {h.map((_, i) => (
              <span key={i}>{i === h.length - 1 ? `${i * LARGURA}+` : i * LARGURA}</span>
            ))}
          </div>
          <p className="emb__legend">
            <span>
              Tempo de resposta (ms); altura em escala de raiz, para as barras pequenas aparecerem
            </span>
          </p>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Média</span>
            <strong>{formatNumber(e.media, 1)} ms</strong>
          </p>
          <p className="emb__tile">
            <span>Pior caso</span>
            <strong data-pior>{formatNumber(e.pior, 1)} ms</strong>
          </p>
          <p className="emb__tile">
            <span>Variação (jitter)</span>
            <strong>{formatNumber(e.jitter, 1)} ms</strong>
          </p>
          <p className={`emb__tile ${e.atrasados ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Passaram do prazo</span>
            <strong data-atrasados>{e.atrasados}</strong>
          </p>
        </div>
        <p
          className={`lw__status ${e.atrasados ? 'lw__status--danger' : 'lw__status--ok'}`}
          aria-live="polite"
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {e.atrasados
            ? `${e.atrasados} falhas de comunicação em 1.000 perguntas, com média de ${formatNumber(e.media, 1)} ms. Em campo, isso vira um alarme intermitente que ninguém consegue reproduzir.`
            : 'Nenhuma resposta passou do prazo: o pior caso cabe com folga.'}
        </p>
      </div>
    </section>
  );
}
