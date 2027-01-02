/*
 * Lesson 40.5: the bit timing of two CAN nodes, and the error counter that
 * takes a broken node off the bus.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { bitTiming, compatible, nodeState, sendFrames, type BitTiming } from './can';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m40.css';

const FCLK = 42e6;

function NodeControls({
  name,
  value,
  onChange,
}: {
  name: string;
  value: BitTiming;
  onChange: (b: BitTiming) => void;
}) {
  const ids = [useId(), useId(), useId()];
  const r = bitTiming(value);
  const field = (
    k: 'prescaler' | 'seg1' | 'seg2',
    label: string,
    min: number,
    max: number,
    i: number,
  ) => (
    <label className="lw__field" htmlFor={ids[i]}>
      <span className="lw__legend">{label}</span>
      <select
        id={ids[i]}
        value={value[k]}
        onChange={(e) => onChange({ ...value, [k]: Number(e.target.value) })}
      >
        {Array.from({ length: max - min + 1 }, (_, j) => min + j).map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="m40__card">
      <h4>{name}</h4>
      <div className="lw__controls lw__controls--cols">
        {field('prescaler', `Prescaler de ${name}`, 1, 12, 0)}
        {field('seg1', `Segmento 1 de ${name}`, 4, 24, 1)}
        {field('seg2', `Segmento 2 de ${name}`, 1, 8, 2)}
      </div>
      <p className="lw__formula">
        {r.quanta} quanta de {formatNumber(r.tq * 1e9, 1)} ns: {formatNumber(r.bitrate / 1000, 1)}{' '}
        kbit/s, amostra em {formatNumber(r.samplePoint * 100, 1)} %
      </p>
    </div>
  );
}

export default function BitTimingCan({ poster }: { poster?: string }) {
  const titleId = useId();
  const [a, setA] = useState<BitTiming>({ fclk: FCLK, prescaler: 6, seg1: 11, seg2: 2 });
  const [b, setB] = useState<BitTiming>({ fclk: FCLK, prescaler: 7, seg1: 11, seg2: 2 });
  const [results, setResults] = useState<boolean[]>([]);
  const ra = bitTiming(a);
  const rb = bitTiming(b);
  const c = compatible(ra, rb);
  const sim = sendFrames(0, results);
  const state = nodeState(sim.tec);
  const add = (ok: boolean, n: number) => setResults((r) => [...r, ...Array(n).fill(ok)]);
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">CAN</p>
        <h3 className="lw__title" id={titleId}>
          Bit timing e o nó que sai do barramento
        </h3>
        <p className="lw__lead">
          Dois nós com o clock do CAN a 42 MHz. Faça os dois concordarem em 500 kbit/s. Depois, faça
          um nó errar até o hardware tirá-lo do barramento.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="can-bench"
          props={{ sync: c.ok, state: state }}
          label="Três nós no mesmo barramento CAN"
          description={`Três placas no mesmo par trançado. ${c.ok ? '' : 'Os nós não se entendem e acendem o LED de erro. '}Nó B: ${state}.`}
          poster={poster}
          caption={
            !c.ok
              ? 'Com taxas diferentes, todos os nós acusam erro.'
              : state === 'bus-off'
                ? 'O nó B saiu do barramento. Os outros dois seguem conversando.'
                : 'Os três nós dividem o mesmo par de fios. O nó B é o que você vai fazer errar.'
          }
        />
        <div className="m40__cols">
          <NodeControls name="nó A" value={a} onChange={setA} />
          <NodeControls name="nó B" value={b} onChange={setB} />
        </div>
        <p
          className={`lw__status ${c.ok ? 'lw__status--ok' : 'lw__status--danger'}`}
          aria-live="polite"
          data-compativel={c.ok ? 'sim' : 'nao'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {c.ok
            ? `Os dois nós se entendem: taxas iguais (diferença de ${formatNumber(c.rateErrorPct, 2)} %) e pontos de amostragem próximos.`
            : `Diferença de ${formatNumber(c.rateErrorPct, 1)} % na taxa e ${formatNumber(c.spGapPct, 1)} pontos no ponto de amostragem. Um nó lê os bits do outro no lugar errado e responde com quadros de erro.`}
        </p>
        <div className="lw__group">
          <p className="lw__legend">Contador de erros de transmissão (TEC) do nó B</p>
          <div className="emb__bar" role="img" aria-label={`TEC ${sim.tec} de 256`}>
            <span
              className={
                state === 'ativo'
                  ? 'emb__seg-b'
                  : state === 'passivo'
                    ? 'emb__seg-c'
                    : 'emb__seg-danger'
              }
              style={{ width: `${Math.min(100, (sim.tec / 256) * 100)}%` }}
            />
          </div>
          <div className="emb__tabs" role="group" aria-label="Enviar quadros">
            <button
              type="button"
              className="lw__btn"
              disabled={state === 'bus-off'}
              onClick={() => add(false, 1)}
            >
              1 quadro com erro (+8)
            </button>
            <button
              type="button"
              className="lw__btn"
              disabled={state === 'bus-off'}
              onClick={() => add(true, 10)}
            >
              10 quadros bons (−1 cada)
            </button>
            <button type="button" className="lw__btn" onClick={() => setResults([])}>
              Religar o nó
            </button>
          </div>
          <div className="emb__tiles">
            <p className="emb__tile">
              <span>TEC</span>
              <strong data-tec={sim.tec}>{sim.tec}</strong>
            </p>
            <p
              className={`emb__tile ${state === 'ativo' ? 'emb__tile--ok' : state === 'passivo' ? 'emb__tile--warn' : 'emb__tile--danger'}`}
            >
              <span>Estado</span>
              <strong data-estado={state}>
                {state === 'ativo'
                  ? 'Erro ativo'
                  : state === 'passivo'
                    ? 'Erro passivo'
                    : 'Bus-off'}
              </strong>
            </p>
          </div>
          <p className="lw__note">
            {state === 'ativo'
              ? 'Erro ativo: o nó transmite normalmente e, ao ver um erro, avisa todo mundo com um quadro de erro.'
              : state === 'passivo'
                ? 'Erro passivo (TEC a partir de 128): o nó ainda transmite, mas não atrapalha mais os outros com quadros de erro ativos e espera mais entre envios.'
                : 'Bus-off (TEC a partir de 256): o hardware desliga o nó do barramento. Um nó defeituoso não derruba a rede. O firmware decide quando tentar voltar.'}
          </p>
        </div>
      </div>
    </section>
  );
}
