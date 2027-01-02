/*
 * Lesson 39.6: the current profile of a battery sensor. Measure with a
 * multimeter on two ranges or with an energy profiler, find the currents that
 * never sleep and fix them one by one. Model in consumo.ts.
 */
import { useId, useState } from 'react';
import { formatSI } from '../m00/formato';
import {
  BATERIA_MAH,
  CORRECOES,
  correnteMedia,
  correnteSono,
  duracaoHoras,
  formatarDuracao,
  leituraMultimetro,
  parcelas,
  perfil,
  type Correcao,
  type Correcoes,
  type Instrumento,
} from './consumo';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m39.css';

const X0 = 52;
const X1 = 392;
const Y_TOP = 14;
const Y_BOT = 186;
const DECADAS = [-6, -5, -4, -3, -2, -1];
const xOf = (t: number) => X0 + (t / 0.12) * (X1 - X0);
const yOf = (i: number) => Y_BOT - ((Math.log10(Math.max(i, 1e-7)) + 6) / 5) * (Y_BOT - Y_TOP);
const ROTULO: Record<number, string> = {
  [-6]: '1 µA',
  [-5]: '10 µA',
  [-4]: '100 µA',
  [-3]: '1 mA',
  [-2]: '10 mA',
  [-1]: '100 mA',
};

export default function PerfilDeConsumo() {
  const id = useId();
  const [fix, setFix] = useState<Correcoes>({});
  const [inst, setInst] = useState<Instrumento>('perfil');

  const sono = correnteSono(fix);
  const media = correnteMedia(fix);
  const horas = duracaoHoras(fix);
  const pts = perfil(fix);
  const d =
    pts.map(([t, i], k) => `${k ? 'L' : 'M'}${xOf(t).toFixed(1)} ${yOf(i).toFixed(1)}`).join('') +
    `L${X1} ${Y_BOT}L${X0} ${Y_BOT}Z`;

  return (
    <section className="lw not-prose" aria-labelledby={`${id}-t`}>
      <div className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 className="lw__title" id={`${id}-t`}>
          A bateria que devia durar anos
        </h3>
        <p className="lw__lead">
          Um sensor acorda a cada minuto, mede, transmite e volta a dormir, numa bateria de{' '}
          {BATERIA_MAH.toLocaleString('pt-BR')} mAh. Meça o consumo e corrija o que não dorme.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Instrumento</legend>
          <div className="lw__choices">
            {(
              [
                ['ma', 'Multímetro, faixa de mA'],
                ['ua', 'Multímetro, faixa de µA'],
                ['perfil', 'Medidor de perfil de energia'],
              ] as [Instrumento, string][]
            ).map(([v, l]) => (
              <label key={v} className="lw__choice">
                <input
                  type="radio"
                  name={`${id}-i`}
                  checked={inst === v}
                  onChange={() => setInst(v)}
                />
                {l}
              </label>
            ))}
          </div>
        </fieldset>

        {inst === 'perfil' ? (
          <figure
            className="m39-chart"
            role="img"
            aria-label={`Perfil de corrente nos primeiros 120 ms do ciclo, em escala logarítmica: ${formatSI(sono, 'A')} dormindo, 6 mA medindo e 40 mA transmitindo.`}
            style={{ margin: 0 }}
          >
            <svg viewBox="0 0 400 210" aria-hidden="true">
              {DECADAS.map((e) => (
                <g key={e}>
                  <line
                    x1={X0}
                    x2={X1}
                    y1={yOf(10 ** e)}
                    y2={yOf(10 ** e)}
                    className="m39-chart__grid"
                  />
                  <text
                    x={X0 - 4}
                    y={yOf(10 ** e) + 3}
                    textAnchor="end"
                    className="m39-chart__text"
                  >
                    {ROTULO[e]}
                  </text>
                </g>
              ))}
              {[0, 0.03, 0.06, 0.09, 0.12].map((t) => (
                <text
                  key={t}
                  x={xOf(t)}
                  y={202}
                  textAnchor={t === 0 ? 'start' : t === 0.12 ? 'end' : 'middle'}
                  className="m39-chart__text"
                >
                  {Math.round(t * 1000)} ms
                </text>
              ))}
              <path d={d} className="m39-chart__area" />
              <text
                x={xOf(0.02)}
                y={yOf(Math.max(6e-3 + sono, sono)) - 6}
                textAnchor="middle"
                className="m39-chart__text"
              >
                mede
              </text>
              <text
                x={xOf(0.045)}
                y={yOf(40e-3 + sono) - 6}
                textAnchor="middle"
                className="m39-chart__text"
              >
                transmite
              </text>
              <text x={xOf(0.09)} y={yOf(sono) - 5} textAnchor="middle" className="m39-chart__text">
                dorme ({formatSI(sono, 'A', 2)})
              </text>
            </svg>
          </figure>
        ) : (
          (() => {
            const m = leituraMultimetro(inst, fix);
            return (
              <div className="lw__output">
                <p className="lw__value-label">Visor do multímetro, com a placa dormindo</p>
                <p className="lw__value" data-visor>
                  {m.visor}
                </p>
                <p className={`lw__status ${m.reinicia ? 'lw__status--danger' : 'lw__status--ok'}`}>
                  <span className="lw__status-dot" aria-hidden="true" />
                  {m.reinicia
                    ? `Na faixa de µA, o multímetro põe uns 100 Ω em série. Quando o rádio puxa 40 mA, caem ${m.quedaNoPico.toFixed(1).replace('.', ',')} V no instrumento e a placa reinicia a cada transmissão.`
                    : inst === 'ma'
                      ? 'Na faixa de mA a queda no instrumento é pequena e a placa funciona, mas a resolução é de 10 µA: correntes pequenas somem no zero.'
                      : 'Leitura estável.'}
                </p>
              </div>
            );
          })()
        )}

        <fieldset className="lw__group">
          <legend className="lw__legend">Correções</legend>
          <div className="m39-correcoes">
            {(Object.keys(CORRECOES) as Correcao[]).map((k) => (
              <label key={k} className="lw__check">
                <input
                  type="checkbox"
                  checked={fix[k] === true}
                  onChange={(e) => setFix((f) => ({ ...f, [k]: e.target.checked }))}
                />
                {CORRECOES[k]}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Dormindo</span>
            <strong data-sono>{formatSI(sono, 'A', 2)}</strong>
          </p>
          <p className="emb__tile">
            <span>Média no ciclo</span>
            <strong data-media>{formatSI(media, 'A', 2)}</strong>
          </p>
          <p className={`emb__tile ${horas > 24 * 365 ? 'emb__tile--ok' : 'emb__tile--danger'}`}>
            <span>A bateria dura</span>
            <strong data-duracao>{formatarDuracao(horas)}</strong>
          </p>
        </div>

        {inst === 'perfil' && (
          <table className="emb__table">
            <caption className="lw__note" style={{ textAlign: 'left' }}>
              Quem consome enquanto a placa dorme. Na bancada, você descobre isso desligando um
              bloco de cada vez; aqui a conta já vem pronta.
            </caption>
            <thead>
              <tr>
                <th scope="col">Parte</th>
                <th scope="col">Corrente</th>
              </tr>
            </thead>
            <tbody>
              {parcelas(fix).map((p) => (
                <tr key={p.id}>
                  <td>{p.label}</td>
                  <td className="emb__num">{p.i === 0 ? '0' : formatSI(p.i, 'A', 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
