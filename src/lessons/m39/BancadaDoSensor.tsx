/*
 * Lesson 39.9: the workshop bench. Six prototype boards, one defect each.
 * Pick a board, an instrument and a test point, note the readings, and pick
 * the diagnosis. Data in oficina.ts.
 */
import { useId, useState } from 'react';
import {
  DIAGNOSTICOS,
  INSTRUMENTOS,
  PLACAS,
  PONTOS,
  conferir,
  ler,
  logDa,
  type Instrumento,
  type PontoId,
} from './oficina';
import Palco from '../embarcados/Palco';
import LogSerial from './LogSerial';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m39.css';

export default function BancadaDoSensor({ poster }: { poster?: string }) {
  const id = useId();
  const [k, setK] = useState(0);
  const [inst, setInst] = useState<Instrumento>('ohm');
  const [ponto, setPonto] = useState<PontoId>('3v3');
  const [diag, setDiag] = useState<string | null>(null);
  const [notas, setNotas] = useState<string[]>([]);
  const [acertos, setAcertos] = useState<number[]>([]);
  const placa = PLACAS[k]!;
  const certo = diag !== null && conferir(placa, diag);
  const leitura = ler(placa, inst, ponto);

  const ligada = inst !== 'ohm';
  const pisca = ligada && placa.defeito !== 'ponte-3v3' && placa.defeito !== 'led-invertido';
  const defeito =
    placa.defeito === 'led-invertido'
      ? 'led-invertido'
      : placa.defeito === 'ponte-3v3' && certo
        ? 'ponte'
        : 'nenhum';

  const medir = () => {
    const linha =
      inst === 'log'
        ? `${INSTRUMENTOS.log}: ${logDa(placa).at(-1)}`
        : `${PONTOS[ponto]}, ${inst === 'ohm' ? 'resistência' : inst === 'volt' ? 'tensão' : 'osciloscópio'}: ${leitura}`;
    setNotas((n) => (n.includes(linha) ? n : [...n, linha]));
  };

  return (
    <section className="lw not-prose" aria-labelledby={`${id}-t`}>
      <div className="lw__head">
        <p className="lw__kicker">Oficina</p>
        <h3 className="lw__title" id={`${id}-t`}>
          Seis placas na bancada
        </h3>
        <p className="lw__lead">
          O primeiro lote do protótipo chegou com um defeito em cada placa. Meça, anote e diga qual
          é. Três são erros de montagem; três, de projeto.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="sensor-board"
          props={{
            probe: inst === 'log' ? 'nenhum' : ponto,
            cable: inst === 'log' ? 'swd' : ligada ? 'fonte' : 'nenhum',
            fault: defeito,
            led: pisca ? 1 : 0,
          }}
          label={`${placa.nome} na bancada`}
          description="A placa do sensor em 3D, com as pontas de prova no ponto de teste escolhido, os fios da fonte quando ela está energizada ou a sonda no conector J2."
          poster={poster}
          caption={
            inst === 'log'
              ? 'A sonda SWD está no J2.'
              : `${ligada ? 'Energizada' : 'Sem energia'}: ponta vermelha em ${PONTOS[ponto]}, preta no GND.`
          }
        />
        <label className="lw__field">
          <span className="lw__legend">Placa</span>
          <select
            value={k}
            onChange={(e) => {
              setK(Number(e.target.value));
              setDiag(null);
              setNotas([]);
            }}
          >
            {PLACAS.map((p, i) => (
              <option key={p.nome} value={i}>
                {p.nome}
                {acertos.includes(i) ? ' (resolvida)' : ''}
              </option>
            ))}
          </select>
        </label>
        <p>
          <strong>Queixa:</strong> {placa.queixa}
        </p>

        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Instrumento</span>
            <select value={inst} onChange={(e) => setInst(e.target.value as Instrumento)}>
              {(Object.keys(INSTRUMENTOS) as Instrumento[]).map((x) => (
                <option key={x} value={x}>
                  {INSTRUMENTOS[x]}
                </option>
              ))}
            </select>
          </label>
          {inst !== 'log' && (
            <label className="lw__field">
              <span className="lw__legend">Ponto de teste</span>
              <select value={ponto} onChange={(e) => setPonto(e.target.value as PontoId)}>
                {(Object.keys(PONTOS) as PontoId[]).map((x) => (
                  <option key={x} value={x}>
                    {PONTOS[x]}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {inst === 'log' ? (
          <LogSerial lines={logDa(placa)} label="Serial e sonda SWD" />
        ) : (
          <div className="lw__output">
            <p className="lw__value-label">Leitura</p>
            <p className="emb__mono" data-leitura aria-live="polite">
              {leitura}
            </p>
          </div>
        )}
        <button type="button" className="lw__btn" onClick={medir}>
          Anotar no caderno
        </button>
        {notas.length > 0 && (
          <ul
            className="lw__note"
            style={{ display: 'grid', gap: '0.25rem' }}
            aria-label="Caderno de bancada"
          >
            {notas.map((n) => (
              <li key={n}>• {n}</li>
            ))}
          </ul>
        )}

        <fieldset className="lw__group">
          <legend className="lw__legend">Diagnóstico da {placa.nome.toLowerCase()}</legend>
          <div className="lw__choices">
            {DIAGNOSTICOS.map((d) => (
              <label key={d.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${id}-d-${k}`}
                  checked={diag === d.id}
                  onChange={() => {
                    setDiag(d.id);
                    if (conferir(placa, d.id)) setAcertos((a) => (a.includes(k) ? a : [...a, k]));
                  }}
                />
                {d.texto}
              </label>
            ))}
          </div>
        </fieldset>
        {diag && (
          <p
            className={`lw__status ${certo ? 'lw__status--ok' : 'lw__status--warn'}`}
            aria-live="polite"
            data-diagnostico={certo ? 'certo' : 'errado'}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            {certo
              ? `Isso, um erro de ${placa.tipo}. ${placa.conserto}`
              : 'As medições não confirmam isso. Volte à queixa: qual medida separaria esta hipótese das outras?'}
          </p>
        )}
        <p className="lw__note" data-placar>
          Placas resolvidas: {acertos.length} de {PLACAS.length}
        </p>
      </div>
    </section>
  );
}
