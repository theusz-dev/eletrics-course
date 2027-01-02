/*
 * Lesson 50.2: an RS-485 bus of eight devices. Choose termination, bias,
 * cable length, bit rate, ground difference and isolation; see the signal at
 * the last device, the idle level and the common-mode voltage.
 */
import { useId, useState } from 'react';
import Palco from '../embarcados/Palco';
import { formatNumber } from '../m00/formato';
import {
  AMPLITUDE_MIN,
  COMPRIMENTOS,
  LIMIAR,
  MODO_COMUM_MAX,
  POLARIZACOES,
  TAXAS,
  TERMINACOES,
  diagnosticar,
  type Bus,
  type Polarizacao,
  type Terminacao,
  type Veredito,
} from './barramento';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m50.css';

const W = 360;
const H = 170;
const PAD = 28;

const EXPLICA: Record<Veredito, string> = {
  repouso:
    'Linha solta sem nível definido: quando ninguém fala, A − B fica abaixo de 200 mV e o receptor pode ler bytes fantasmas. Falta polarização, ou ela é fraca para a terminação que há.',
  reflexao:
    'Reflexões: o sinal bate na ponta sem terminação e volta. O receptor vê bordas falsas ou lê o bit errado no meio do bit.',
  'modo-comum': `O terra do último aparelho está longe demais do terra do mestre: o receptor sai da faixa de modo comum (−7 V a +12 V). Erros, e risco de queimar o transceptor.`,
  sobrecarga: `Terminação demais: a carga entre A e B fica tão baixa que o transmissor não consegue ${formatNumber(AMPLITUDE_MIN, 1)} V de diferença.`,
  limite:
    'Fora da regra prática de taxa × comprimento (até cerca de 10⁸). As perdas do cabo, que este modelo não mostra, arredondam as bordas: baixe a taxa ou encurte o cabo.',
};

const taxa = (b: number) => (b >= 1e6 ? '1 Mbit/s' : `${b.toLocaleString('pt-BR')} bit/s`);

export default function BarramentoRs485({ poster }: { poster?: string }) {
  const titleId = useId();
  const [b, setB] = useState<Bus>({
    terminacao: 'nenhuma',
    polarizacao: 'nenhuma',
    metros: 300,
    baud: 115200,
    difTerra: 0,
    isolado: false,
  });
  const set = (p: Partial<Bus>) => setB((x) => ({ ...x, ...p }));
  const d = diagnosticar(b);
  const o = d.onda;
  const vmax = 8;
  const sx = (t: number) => PAD + ((t + 0.25) / 2.25) * (W - PAD - 8);
  const sy = (v: number) => H / 2 - (Math.max(-vmax, Math.min(vmax, v)) / vmax) * (H / 2 - 12);
  const path = o.pontos
    .map((p, i) => `${i ? 'L' : 'M'}${sx(p.t).toFixed(1)},${sy(p.v).toFixed(1)}`)
    .join('');
  const ok = d.problemas.length === 0;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">RS-485</p>
        <h3 className="lw__title" id={titleId}>
          Um barramento de oito aparelhos
        </h3>
        <p className="lw__lead">
          O mestre manda um bit 1 e um bit 0. A tela mostra A − B chegando no último aparelho da
          linha, e as linhas laranja marcam onde a serial lê cada bit.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="modbus-panel"
          props={{
            active: 0,
            terminators: { nenhuma: 'nenhum', uma: 'fim', duas: 'pontas', todas: 'todos' }[
              b.terminacao
            ],
          }}
          label="Aparelhos na mesma linha"
          description="Um CLP e quatro dos aparelhos num painel, ligados em linha por um par trançado."
          poster={poster}
          caption="O par passa de aparelho em aparelho, sem estrela. Mude a terminação e veja onde ficam os resistores de 120 Ω."
        />
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Terminação de 120 Ω</span>
            <select
              value={b.terminacao}
              onChange={(e) => set({ terminacao: e.target.value as Terminacao })}
            >
              {TERMINACOES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Polarização (no mestre)</span>
            <select
              value={b.polarizacao}
              onChange={(e) => set({ polarizacao: e.target.value as Polarizacao })}
            >
              {POLARIZACOES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Comprimento do cabo</span>
            <select value={b.metros} onChange={(e) => set({ metros: Number(e.target.value) })}>
              {COMPRIMENTOS.map((m) => (
                <option key={m} value={m}>
                  {m.toLocaleString('pt-BR')} m
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Taxa</span>
            <select value={b.baud} onChange={(e) => set({ baud: Number(e.target.value) })}>
              {TAXAS.map((t) => (
                <option key={t} value={t}>
                  {taxa(t)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <svg
          className="m50__tela"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`A menos B no último aparelho: leitura no meio do bit 1 = ${formatNumber(o.amostra1, 2)} V, no meio do bit 0 = ${formatNumber(o.amostra0, 2)} V, ${o.transicoes} mudanças de nível vistas pelo receptor.`}
        >
          {[-6, -3, 0, 3, 6].map((v) => (
            <g key={v}>
              <line x1={PAD} x2={W - 8} y1={sy(v)} y2={sy(v)} className="m50__grade" />
              <text x={2} y={sy(v) + 4}>
                {v > 0 ? `+${v}` : v} V
              </text>
            </g>
          ))}
          <line x1={PAD} x2={W - 8} y1={sy(LIMIAR)} y2={sy(LIMIAR)} className="m50__limiar" />
          <line x1={PAD} x2={W - 8} y1={sy(-LIMIAR)} y2={sy(-LIMIAR)} className="m50__limiar" />
          {[0.5, 1.5].map((t, i) => {
            const v = i === 0 ? o.amostra1 : o.amostra0;
            const certo = i === 0 ? v >= LIMIAR : v <= -LIMIAR;
            return (
              <g key={t}>
                <line x1={sx(t)} x2={sx(t)} y1={8} y2={H - 8} className="m50__amostra" />
                <circle
                  cx={sx(t)}
                  cy={sy(v)}
                  r={4}
                  className={
                    certo ? 'm50__amostra-ponto' : 'm50__amostra-ponto m50__amostra-ponto--erro'
                  }
                />
                <text x={sx(t) + 4} y={16}>
                  bit {i === 0 ? 1 : 0}
                </text>
              </g>
            );
          })}
          <path d={path} className="m50__curva" />
        </svg>
        <p className="emb__legend">
          <span>Tela: 2,25 bits de {taxa(b.baud)}</span>
          <span>Tracejado: ±200 mV, o limiar do receptor</span>
          <span>Atraso do cabo: {formatNumber(o.td / 1000, 2)} µs</span>
        </p>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__range">
            <span className="lw__range-head">
              <span>Terra do último aparelho abaixo do mestre</span>
              <strong>{b.difTerra} V</strong>
            </span>
            <input
              type="range"
              min={0}
              max={15}
              step={1}
              value={b.difTerra}
              onChange={(e) => set({ difTerra: Number(e.target.value) })}
            />
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={b.isolado}
              onChange={(e) => set({ isolado: e.target.checked })}
            />
            Transceptor isolado no último aparelho
          </label>
        </div>
        <div className="emb__tiles">
          <p className={`emb__tile ${d.repouso < LIMIAR ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>A − B com a linha solta</span>
            <strong data-repouso>{formatNumber(d.repouso * 1000, 0)} mV</strong>
          </p>
          <p className={`emb__tile ${d.amplitude < AMPLITUDE_MIN ? 'emb__tile--danger' : ''}`}>
            <span>Nível do transmissor</span>
            <strong>{formatNumber(d.amplitude, 2)} V</strong>
          </p>
          <p className={`emb__tile ${d.modoComum > MODO_COMUM_MAX ? 'emb__tile--danger' : ''}`}>
            <span>Modo comum no receptor</span>
            <strong>{formatNumber(d.modoComum, 1)} V</strong>
          </p>
          <p
            className={`emb__tile ${o.amostrasCertas && o.transicoes === 2 ? 'emb__tile--ok' : 'emb__tile--danger'}`}
          >
            <span>Mudanças de nível vistas</span>
            <strong data-transicoes>{o.transicoes} (o certo é 2)</strong>
          </p>
        </div>
        <div
          className={`lw__status ${ok ? 'lw__status--ok' : 'lw__status--danger'}`}
          aria-live="polite"
          data-barramento={ok ? 'ok' : d.problemas.join(' ')}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {ok ? (
            'Linha robusta: nível definido em repouso, sinal limpo no meio de cada bit e modo comum dentro da faixa.'
          ) : (
            <ul style={{ margin: 0, paddingLeft: '1.1rem' }}>
              {d.problemas.map((p) => (
                <li key={p}>{EXPLICA[p]}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
