/*
 * Lesson 39.5: measure the latency and the duration of an interrupt with a
 * debug pin on the scope. CH1 is the button, CH2 the pin the handler sets
 * and clears. Persistence shows the jitter; a second view zooms into the
 * edge to show the ringing of a long ground lead. Model in latencia.ts.
 */
import { useId, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import {
  borda,
  capturas,
  fRingue,
  picoDaBorda,
  pinoDepuracao,
  resumo,
  sinalBotao,
  type Cenario,
  type Clock,
  type Corpo,
  type Terra,
} from './latencia';
import TelaDeOsciloscopio, { CH1, CH2, type ScopeTrace } from './TelaDeOsciloscopio';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m39.css';

const CENARIOS: [Cenario, string][] = [
  ['sozinha', 'Só esta interrupção'],
  ['prioridade', 'Outra interrupção, mais prioritária, às vezes rodando'],
  ['critica', 'Laço principal com interrupções desligadas por 40 µs'],
];

const T0 = -5e-6;
const TDIV = 5e-6;
const T1 = T0 + 10 * TDIV;
const us = (s: number) => `${formatNumber(s * 1e6, 2)} µs`;

export default function LatenciaNoOsciloscopio() {
  const id = useId();
  const [vista, setVista] = useState<'isr' | 'borda'>('isr');
  const [clock, setClock] = useState<Clock>(16);
  const [cenario, setCenario] = useState<Cenario>('sozinha');
  const [corpo, setCorpo] = useState<Corpo>('flag');
  const [persist, setPersist] = useState(false);
  const [n, setN] = useState(1);
  const [terra, setTerra] = useState<Terra>('jacare');

  const todas = capturas(clock, cenario, corpo, n);
  const atual = todas.at(-1)!;
  const vistas = persist ? todas : [atual];
  const rs = resumo(vistas);

  const traces: ScopeTrace[] =
    vista === 'isr'
      ? [
          {
            id: 'btn',
            label: 'CH1',
            color: CH1,
            perDiv: 2,
            zeroDiv: 1,
            points: sinalBotao(T0, T1),
          },
          ...vistas.slice(0, -1).map((c, i) => ({
            id: `old${i}`,
            label: 'CH2',
            color: CH2,
            perDiv: 2,
            zeroDiv: -3,
            faded: true,
            points: pinoDepuracao(c, T0, T1),
          })),
          {
            id: 'dbg',
            label: 'CH2',
            color: CH2,
            perDiv: 2,
            zeroDiv: -3,
            points: pinoDepuracao(atual, T0, T1),
          },
        ]
      : [{ id: 'edge', label: 'CH1', color: CH1, perDiv: 1, zeroDiv: -2, points: borda(terra) }];

  const muda =
    <T,>(f: (v: T) => void) =>
    (v: T) => {
      f(v);
      setN(1);
    };

  return (
    <section className="lw not-prose" aria-labelledby={`${id}-t`}>
      <div className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 className="lw__title" id={`${id}-t`}>
          Medir uma interrupção com um pino
        </h3>
        <p className="lw__lead">
          CH1 é o botão. CH2 é um pino que a interrupção liga na primeira linha e desliga na última.
          A distância entre as bordas é a latência; a largura do pulso é a duração.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Vista">
          <button
            type="button"
            className="lw__btn"
            aria-pressed={vista === 'isr'}
            onClick={() => setVista('isr')}
          >
            A interrupção (5 µs/div)
          </button>
          <button
            type="button"
            className="lw__btn"
            aria-pressed={vista === 'borda'}
            onClick={() => setVista('borda')}
          >
            Zoom na borda (10 ns/div)
          </button>
        </div>

        {vista === 'isr' ? (
          <>
            <div className="lw__controls lw__controls--cols">
              <label className="lw__field">
                <span className="lw__legend">Clock do processador</span>
                <select
                  value={clock}
                  onChange={(e) => muda(setClock)(Number(e.target.value) as Clock)}
                >
                  <option value={16}>16 MHz</option>
                  <option value={64}>64 MHz</option>
                </select>
              </label>
              <label className="lw__field">
                <span className="lw__legend">O que mais está acontecendo</span>
                <select
                  value={cenario}
                  onChange={(e) => muda(setCenario)(e.target.value as Cenario)}
                >
                  {CENARIOS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label className="lw__field">
                <span className="lw__legend">Corpo da interrupção</span>
                <select value={corpo} onChange={(e) => muda(setCorpo)(e.target.value as Corpo)}>
                  <option value="flag">Só marca uma flag</option>
                  <option value="printf">Chama printf com 20 caracteres</option>
                </select>
              </label>
            </div>
            <div className="m39-chips">
              <button
                type="button"
                className="lw__btn lw__btn--primary"
                onClick={() => setN((k) => k + 1)}
              >
                Apertar o botão de novo
              </button>
              <label className="lw__check">
                <input
                  type="checkbox"
                  checked={persist}
                  onChange={(e) => setPersist(e.target.checked)}
                />
                Persistência (guardar as capturas na tela)
              </label>
            </div>
            <TelaDeOsciloscopio
              label={`Osciloscópio, gatilho na borda de subida do CH1. Latência desta captura: ${us(atual.latencia)}; duração: ${formatSI(atual.duracao, 's')}.`}
              tDiv={TDIV}
              t0={T0}
              traces={traces}
              cursors={[
                { t: 0, label: 'borda' },
                { t: atual.latencia, label: `+${us(atual.latencia)}` },
              ]}
              status={`Trig CH1 ↑ 1,6 V${persist ? '  persist.' : ''}`}
            />
            <div className="emb__tiles">
              <p className="emb__tile">
                <span>Latência (esta captura)</span>
                <strong data-latencia>{us(atual.latencia)}</strong>
              </p>
              <p className={`emb__tile ${corpo === 'printf' ? 'emb__tile--danger' : ''}`}>
                <span>Duração da interrupção</span>
                <strong data-duracao>
                  {corpo === 'printf' ? formatSI(atual.duracao, 's') : us(atual.duracao)}
                </strong>
              </p>
              <p className={`emb__tile ${persist && rs.jitter > 1e-6 ? 'emb__tile--warn' : ''}`}>
                <span>
                  {persist
                    ? `Pior latência em ${vistas.length} capturas`
                    : 'Ligue a persistência para ver o pior caso'}
                </span>
                <strong data-pior>{persist ? us(rs.max) : '—'}</strong>
              </p>
            </div>
            {corpo === 'printf' && (
              <p className="lw__status lw__status--danger">
                <span className="lw__status-dot" aria-hidden="true" />O pulso sai da tela: o printf
                espera a serial mandar cada caractere. Durante {formatSI(atual.duracao, 's')},
                nenhuma interrupção de prioridade igual ou menor é atendida.
              </p>
            )}
          </>
        ) : (
          <>
            <fieldset className="lw__group">
              <legend className="lw__legend">Terra da ponta de prova</legend>
              <div className="lw__choices">
                <label className="lw__choice">
                  <input
                    type="radio"
                    name={`${id}-g`}
                    checked={terra === 'jacare'}
                    onChange={() => setTerra('jacare')}
                  />
                  Fio com garra jacaré (15 cm)
                </label>
                <label className="lw__choice">
                  <input
                    type="radio"
                    name={`${id}-g`}
                    checked={terra === 'mola'}
                    onChange={() => setTerra('mola')}
                  />
                  Mola curta na ponta
                </label>
              </div>
            </fieldset>
            <TelaDeOsciloscopio
              label={`Borda de subida do pino de depuração, 10 ns por divisão, pico de ${formatNumber(picoDaBorda(terra), 1)} V.`}
              tDiv={10e-9}
              t0={-20e-9}
              traces={traces}
              lines={[{ traceId: 'edge', value: 3.3, label: '3,3 V' }]}
              status="Trig CH1 ↑"
            />
            <div className="emb__tiles">
              <p
                className={`emb__tile ${terra === 'jacare' ? 'emb__tile--warn' : 'emb__tile--ok'}`}
              >
                <span>Pico na tela</span>
                <strong data-pico>{formatNumber(picoDaBorda(terra), 1)} V</strong>
              </p>
              <p className="emb__tile">
                <span>Frequência do ringing</span>
                <strong>{formatSI(fRingue(terra), 'Hz')}</strong>
              </p>
            </div>
            <p className="lw__note">
              Boa parte dessa oscilação não está no pino: é o laço formado pela ponta e pelo fio de
              terra que ressoa. Com a mola, a oscilação sobe para além da banda de um osciloscópio
              de 100 MHz e some.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
