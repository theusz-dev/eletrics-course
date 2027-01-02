/*
 * Lesson 46.7: the same FIR filter in four versions, with the estimated
 * cycles per sample and the CPU share at 48 kHz on an 80 MHz core.
 */
import { useId, useState } from 'react';
import { VERSIONS, cpuShare, cyclesPerSample } from './fir';
import { formatNumber } from '../m00/formato';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m46.css';

export default function QuatroFiltros() {
  const titleId = useId();
  const tId = useId();
  const mId = useId();
  const [taps, setTaps] = useState(32);
  const [mhz, setMhz] = useState(80);
  const fs = 48000;
  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Otimização</p>
        <h3 className="lw__title" id={titleId}>
          O mesmo filtro em quatro versões
        </h3>
        <p className="lw__lead">
          Um filtro FIR em Q15 aplicado a áudio a 48 kHz. Ciclos estimados para um Cortex-M4 com
          memória sem espera; na sua placa, meça com o contador de ciclos.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field" htmlFor={tId}>
            <span className="lw__legend">Coeficientes do filtro</span>
            <select id={tId} value={taps} onChange={(e) => setTaps(Number(e.target.value))}>
              {[16, 32, 64, 128].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field" htmlFor={mId}>
            <span className="lw__legend">Clock do núcleo</span>
            <select id={mId} value={mhz} onChange={(e) => setMhz(Number(e.target.value))}>
              {[48, 80, 168].map((n) => (
                <option key={n} value={n}>
                  {n} MHz
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="emb__scroll" tabIndex={0} role="region" aria-label="As quatro versões">
          <table className="emb__table">
            <thead>
              <tr>
                <th scope="col">Versão</th>
                <th scope="col">Ciclos por amostra</th>
                <th scope="col">CPU a 48 kHz</th>
                <th scope="col">O que mudou</th>
              </tr>
            </thead>
            <tbody>
              {VERSIONS.map((v) => {
                const c = cyclesPerSample(v.id, taps);
                const share = cpuShare(c, fs, mhz);
                return (
                  <tr key={v.id} data-versao={v.id} data-ciclos={c}>
                    <th scope="row">{v.name}</th>
                    <td className="emb__num">{formatNumber(c, 0)}</td>
                    <td className={`emb__num ${share > 1 ? 'm46__muted' : ''}`}>
                      {share > 1 ? 'não dá conta' : `${formatNumber(share * 100, 1)} %`}
                    </td>
                    <td>{v.how}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="lw__note">
          O maior salto é de graça: ligar a otimização do compilador. Os seguintes custam trabalho e
          legibilidade, e só valem se a medição mostrar que o filtro é o gargalo.
        </p>
      </div>
    </section>
  );
}
