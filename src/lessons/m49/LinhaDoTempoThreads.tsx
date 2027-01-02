/*
 * Lesson 49.3: three Zephyr threads on one CPU. Change priorities, the cost
 * of the filter and the size of the k_msgq and watch the timeline.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { PADRAO, PRAZO_SENSOR, simular, trechos, type ThreadSpec } from './escalonador';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m49.css';

const PRIOS = [-1, 3, 5, 7, 8, 10];
const FILAS = [4, 8, 10, 16];
const JANELA = 1000;
const T0 = 70;
const ESC = 0.642;
const COR: Record<ThreadSpec['id'], string> = {
  sensor: 'emb__seg-a',
  filtro: 'emb__seg-c',
  radio: 'emb__seg-b',
};

export default function LinhaDoTempoThreads() {
  const titleId = useId();
  const [prio, setPrio] = useState<Record<ThreadSpec['id'], number>>({
    sensor: 5,
    filtro: 8,
    radio: 7,
  });
  const [custoFiltro, setCustoFiltro] = useState(60);
  const [fila, setFila] = useState(16);

  const threads = PADRAO.map((t) => ({
    ...t,
    prioridade: prio[t.id],
    custo: t.id === 'filtro' ? custoFiltro : t.custo,
  }));
  const r = simular({ threads, filaMax: fila });
  const runs = trechos(r.linha.slice(0, JANELA));
  const atrasado = r.pior.sensor > PRAZO_SENSOR;
  const perdeu = r.perdidos.sensor + r.perdidos.filtro + r.perdidos.radio;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Threads no Zephyr</p>
        <h3 className="lw__title" id={titleId}>
          Linha do tempo das threads
        </h3>
        <p className="lw__lead">
          O sensor lê a cada 100 ms e põe a leitura numa fila (k_msgq). O filtro roda a cada 250 ms.
          O rádio acorda a cada 1 s e esvazia a fila. Número menor é prioridade maior; negativo é
          cooperativa.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          {PADRAO.map((t) => (
            <label key={t.id} className="lw__field">
              <span className="lw__legend">Prioridade do {t.nome}</span>
              <select
                value={prio[t.id]}
                onChange={(e) => setPrio((p) => ({ ...p, [t.id]: Number(e.target.value) }))}
              >
                {PRIOS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                    {p < 0 ? ' (cooperativa)' : ''}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label className="lw__field">
            <span className="lw__legend">Tamanho da fila</span>
            <select value={fila} onChange={(e) => setFila(Number(e.target.value))}>
              {FILAS.map((f) => (
                <option key={f} value={f}>
                  {f} mensagens
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="lw__range">
          <span className="lw__range-head">
            <span>Tempo de CPU do filtro a cada execução</span>
            <output className="emb__mono">{custoFiltro} ms</output>
          </span>
          <input
            type="range"
            min={20}
            max={240}
            step={10}
            value={custoFiltro}
            onChange={(e) => setCustoFiltro(Number(e.target.value))}
          />
        </label>
        <div className="emb__scroll" tabIndex={0} aria-label="Linha do tempo do primeiro segundo">
          <svg
            className="z49__timeline"
            viewBox="0 0 720 168"
            role="img"
            aria-label="Quem usa a CPU em cada milissegundo, de 0 a 1.000 ms"
          >
            {(['sensor', 'filtro', 'radio', null] as const).map((id, lane) => (
              <g key={String(id)}>
                <text x={60} y={lane * 34 + 25} textAnchor="end" className="z49__txt">
                  {id === 'radio' ? 'rádio' : (id ?? 'idle')}
                </text>
                <rect
                  x={T0}
                  y={lane * 34 + 7}
                  width={JANELA * ESC}
                  height={27}
                  rx={4}
                  className="z49__lane"
                />
                {runs
                  .filter((s) => s.id === id)
                  .map((s) => (
                    <rect
                      key={s.inicio}
                      x={T0 + s.inicio * ESC}
                      y={lane * 34 + 9}
                      width={Math.max(2, (s.fim - s.inicio) * ESC)}
                      height={23}
                      rx={1.5}
                      className={id ? COR[id] : 'z49__idle'}
                    />
                  ))}
              </g>
            ))}
            {[0, 200, 400, 600, 800, 1000].map((t) => (
              <g key={t}>
                <line x1={T0 + t * ESC} x2={T0 + t * ESC} y1={4} y2={144} className="z49__grade" />
                <text
                  x={T0 + t * ESC}
                  y={161}
                  textAnchor={t === 1000 ? 'end' : t ? 'middle' : 'start'}
                  className="z49__txt"
                >
                  {formatNumber(t, 0)}
                  {t === 1000 ? ' ms' : ''}
                </text>
              </g>
            ))}
          </svg>
        </div>
        <div className="emb__tiles">
          <p className={`emb__tile ${atrasado ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Pior atraso do sensor (prazo {PRAZO_SENSOR} ms)</span>
            <strong data-atraso-sensor>{r.pior.sensor} ms</strong>
          </p>
          <p className={`emb__tile ${r.descartadas ? 'emb__tile--danger' : ''}`}>
            <span>Leituras descartadas (fila cheia)</span>
            <strong data-descartadas>{r.descartadas}</strong>
          </p>
          <p className="emb__tile">
            <span>Pico da fila</span>
            <strong>
              {r.filaPico} de {fila}
            </strong>
          </p>
          <p className={`emb__tile ${perdeu ? 'emb__tile--danger' : ''}`}>
            <span>CPU no idle</span>
            <strong>{formatNumber((100 * r.ocioso) / r.linha.length, 0)} %</strong>
          </p>
        </div>
        <p
          className={`lw__status ${atrasado || r.descartadas || perdeu ? 'lw__status--danger' : 'lw__status--ok'}`}
          aria-live="polite"
          data-resultado={atrasado || r.descartadas || perdeu ? 'problema' : 'ok'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {perdeu
            ? 'A CPU não dá conta: há execuções que nem começam antes da próxima. Nenhuma prioridade resolve isso.'
            : atrasado
              ? `O sensor esperou até ${r.pior.sensor} ms por outra thread. Dê a ele a maior prioridade e deixe o trabalho pesado nas menores.`
              : r.descartadas
                ? `A fila encheu: o sensor produz 10 leituras por segundo e o rádio só esvazia uma vez por segundo. ${r.descartadas} leituras foram perdidas em 2 s.`
                : 'O sensor é atendido em poucos milissegundos, a fila não enche e sobra CPU para dormir.'}
        </p>
      </div>
    </section>
  );
}
