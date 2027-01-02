/*
 * Lesson 50.8: the PLC of module 29 reads the workshop transmitter. The
 * reference firmware and seven colleagues' transmitters, each with one classic
 * Modbus bug. Run the PLC's requests, read the bytes, pick the diagnosis.
 */
import { useId, useMemo, useState } from 'react';
import Palco from '../embarcados/Palco';
import {
  CASOS,
  OPERACOES,
  executarOperacao,
  transmissorNovo,
  type Defeito,
  type Leitura,
  type Operacao,
} from './transmissor';
import type { Transmissor } from './escravo';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m50.css';

/** Fixed shuffle so the right answer is not always first (and SSR matches). */
const ORDEM = [
  [1, 0, 2],
  [2, 1, 0],
  [0, 2, 1],
  [1, 2, 0],
  [2, 0, 1],
  [0, 1, 2],
  [1, 0, 2],
];

const CLASSE = { tx: 'emb__in', rx: undefined, clp: 'emb__sys', erro: 'emb__err' } as const;

export default function TransmissoresComDefeito({ poster }: { poster?: string }) {
  const titleId = useId();
  const [k, setK] = useState(-1);
  const [estado, setEstado] = useState<Transmissor>(transmissorNovo);
  const [log, setLog] = useState<Leitura['linhas']>([]);
  const [resposta, setResposta] = useState<Record<number, number>>({});
  const caso = k >= 0 ? CASOS[k] : undefined;
  const defeito: Defeito = caso?.defeito ?? 'nenhum';
  const opcoes = useMemo(() => (caso ? ORDEM[k]!.map((i) => caso.opcoes[i]!) : []), [caso, k]);
  const escolhida = resposta[k];
  const acertos = CASOS.filter((_, i) => {
    const r = resposta[i];
    return r !== undefined && ORDEM[i]![r] === 0;
  }).length;

  function rodar(op: Operacao) {
    const r = executarOperacao(defeito, op, estado);
    setEstado(r.estado);
    setLog((l) => [...l, ...r.linhas, { tipo: 'clp' as const, texto: '' }].slice(-60));
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={titleId}>
          Sete transmissores com defeito
        </h3>
        <p className="lw__lead">
          O CLP lê o transmissor de temperatura pela linha RS-485. A versão de referência e sete
          transmissores de colegas, cada um com um erro clássico de firmware Modbus. Rode as
          operações do CLP, leia os bytes e diga qual é o defeito.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="modbus-panel"
          props={{ active: log.length ? 1 : 0, text: caso ? `PLACA ${caso.placa}` : 'REFERÊNCIA' }}
          label="O transmissor na linha"
          description={`Painel com o CLP e, ao lado, ${caso ? `o transmissor ${caso.placa}` : 'o transmissor de referência'}, na mesma linha RS-485 dos outros aparelhos.`}
          poster={poster}
        />
        <label className="lw__field">
          <span className="lw__legend">Transmissor</span>
          <select
            value={k}
            onChange={(e) => {
              setK(Number(e.target.value));
              setEstado(transmissorNovo());
              setLog([]);
            }}
          >
            <option value={-1}>Versão de referência (sem defeito)</option>
            {CASOS.map((c, i) => (
              <option key={c.placa} value={i}>
                Transmissor {c.placa}
                {resposta[i] !== undefined ? (ORDEM[i]![resposta[i]!] === 0 ? ' ✓' : ' ✗') : ''}
              </option>
            ))}
          </select>
        </label>
        {caso && (
          <p className="lw__note" data-queixa>
            <strong>Queixa:</strong> {caso.queixa}
          </p>
        )}
        <div className="emb__tabs" role="group" aria-label="Operações do CLP">
          {OPERACOES.map((o) => (
            <button key={o.id} type="button" className="lw__btn" onClick={() => rodar(o.id)}>
              {o.label}
            </button>
          ))}
        </div>
        <div className="emb__term">
          <pre
            className="emb__term-log"
            aria-live="polite"
            aria-label="Analisador da linha e leituras do CLP"
            data-terminal
          >
            {log.length === 0 ? (
              <span className="emb__sys">
                Linha RS-485 a 19.200 bit/s, 8E1. Escolha uma operação do CLP.{'\n'}
              </span>
            ) : (
              log.map((l, i) => (
                <span key={i} className={CLASSE[l.tipo]}>
                  {l.texto}
                  {'\n'}
                </span>
              ))
            )}
          </pre>
        </div>
        {caso && (
          <fieldset className="lw__group">
            <legend className="lw__legend">Qual é o defeito?</legend>
            <div className="lw__choices lw__choices--stack">
              {opcoes.map((o, i) => (
                <label key={i} className="lw__choice">
                  <input
                    type="radio"
                    name={`tt-${k}`}
                    checked={escolhida === i}
                    onChange={() => setResposta((r) => ({ ...r, [k]: i }))}
                  />
                  {o.texto}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {caso && escolhida !== undefined && (
          <p
            className={`lw__status ${opcoes[escolhida]!.certo ? 'lw__status--ok' : 'lw__status--danger'}`}
            aria-live="polite"
            data-diagnostico={opcoes[escolhida]!.certo ? 'certo' : 'errado'}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            {opcoes[escolhida]!.certo ? 'Isso. ' : 'Ainda não. '}
            {opcoes[escolhida]!.porque}
          </p>
        )}
        <p className="lw__note" data-acertos>
          Diagnósticos certos: {acertos} de {CASOS.length}
        </p>
      </div>
    </section>
  );
}
