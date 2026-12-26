/*
 * Lesson 32.8: shrink the model and make the battery last. Int8 quantization
 * of a few weights and the size of the whole model, then the battery life of
 * a sensor that sleeps, wakes, runs the model and sometimes uses Wi-Fi.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { SAMPLE_WEIGHTS, TYPICAL, batteryLife, modelBytes, quantize } from './energia';
import '../m00/widget.css';
import './m32.css';

const PARAMS = [20_000, 60_000, 250_000, 1_000_000];
const INTERVALS = [
  { s: 1, label: '1 s' },
  { s: 10, label: '10 s' },
  { s: 60, label: '1 min' },
  { s: 600, label: '10 min' },
];
const WIFI = [
  { id: 'eventos', label: 'Só quando detecta algo (5 por dia)', perDay: (_: number) => 5 },
  {
    id: 'tudo',
    label: 'Toda leitura vai para a nuvem',
    perDay: (interval: number) => 86_400 / interval,
  },
];
/** Flash free for the model on an ESP32 class board (kB). */
const FLASH = 3000;

const kb = (bytes: number) => `${formatNumber(bytes / 1000, bytes < 10_000 ? 1 : 0)} kB`;

function life(days: number) {
  if (days >= 365) return `${formatNumber(days / 365, 1)} anos`;
  if (days >= 2) return `${formatNumber(days, 0)} dias`;
  return `${formatNumber(days * 24, 0)} horas`;
}

export default function ModeloNaBateria() {
  const titleId = useId();
  const [params, setParams] = useState(250_000);
  const [int8, setInt8] = useState(true);
  const [interval, setIntervalS] = useState(60);
  const [wifi, setWifi] = useState('eventos');
  const q = quantize(SAMPLE_WEIGHTS);
  const bytes = modelBytes(params, int8 ? 8 : 32);
  const perDay = WIFI.find((w) => w.id === wifi)!.perDay(interval);
  const b = batteryLife({ ...TYPICAL, interval, wifi: { ...TYPICAL.wifi, perDay } });

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Memória e energia</p>
        <h3 className="lw__title" id={titleId}>
          Encolha o modelo e faça a bateria durar
        </h3>
        <p className="lw__lead">
          Primeiro, os pesos de um neurônio passados para inteiros de 8 bits. Depois, o tamanho do
          modelo inteiro e quanto dura uma bateria de 2.000 mAh.
        </p>
      </div>
      <div className="lw__body">
        <div
          className="m32__rolagem"
          tabIndex={0}
          role="region"
          aria-label="Tabela de quantização (role para os lados)"
        >
          <table className="m32__tabela">
            <caption>
              Quantização: escala = {formatNumber(q.scale, 5)} (o maior peso dividido por 127)
            </caption>
            <thead>
              <tr>
                <th scope="col">Peso real</th>
                {SAMPLE_WEIGHTS.map((w, i) => (
                  <td key={i}>{formatNumber(w, 3)}</td>
                ))}
              </tr>
              <tr>
                <th scope="col">Inteiro de 8 bits</th>
                {q.q.map((v, i) => (
                  <td key={i}>{v}</td>
                ))}
              </tr>
              <tr>
                <th scope="col">De volta</th>
                {q.back.map((v, i) => (
                  <td key={i}>{formatNumber(v, 3)}</td>
                ))}
              </tr>
            </thead>
          </table>
        </div>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Parâmetros do modelo</span>
            <select value={params} onChange={(e) => setParams(Number(e.target.value))}>
              {PARAMS.map((p) => (
                <option key={p} value={p}>
                  {formatNumber(p, 0)}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__check">
            <input type="checkbox" checked={int8} onChange={(e) => setInt8(e.target.checked)} />
            Pesos em inteiros de 8 bits
          </label>
        </div>
        <div className="m32__numeros">
          <p className="m32__numero">
            <span>Tamanho dos pesos</span>
            <strong data-tamanho>{kb(bytes)}</strong>
          </p>
          <p className="m32__numero">
            <span>Da flash livre (3 MB)</span>
            <strong>{formatNumber((bytes / 1000 / FLASH) * 100, 0)} %</strong>
          </p>
          <p className="m32__numero">
            <span>Maior erro de um peso</span>
            <strong>{int8 ? formatNumber(q.maxError, 4) : '0'}</strong>
          </p>
        </div>
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Acorda a cada</span>
            <select value={interval} onChange={(e) => setIntervalS(Number(e.target.value))}>
              {INTERVALS.map((i) => (
                <option key={i.s} value={i.s}>
                  {i.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Wi-Fi</span>
            <select value={wifi} onChange={(e) => setWifi(e.target.value)}>
              {WIFI.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="m32__numeros">
          <p className="m32__numero">
            <span>Corrente média</span>
            <strong data-media>
              {b.average >= 1e-3
                ? `${formatNumber(b.average * 1000, 2)} mA`
                : `${formatNumber(b.average * 1e6, 0)} µA`}
            </strong>
          </p>
          <p className="m32__numero">
            <span>Duração da bateria</span>
            <strong data-duracao>{life(b.days)}</strong>
          </p>
        </div>
        <div role="status">
          {bytes / 1000 > FLASH ? (
            <p className="lw__status lw__status--danger">
              <strong>O modelo não cabe.</strong> {kb(bytes)} de pesos para 3 MB livres. Com
              inteiros de 8 bits, ele fica quatro vezes menor.
            </p>
          ) : b.days < 60 ? (
            <p className="lw__status lw__status--warn">
              <strong>A bateria dura {life(b.days)}.</strong> Quem gasta é o Wi-Fi, não o modelo:
              decidir no chip e mandar só o resultado é o que faz a bateria durar.
            </p>
          ) : (
            <p className="lw__status lw__status--ok">
              <strong>A bateria dura {life(b.days)}</strong> (sem contar a autodescarga). O chip
              passa quase todo o tempo dormindo.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
