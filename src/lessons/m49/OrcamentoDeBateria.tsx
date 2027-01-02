/*
 * Lesson 49.7: the energy budget of a LoRaWAN sensor. Each choice moves the
 * charge per cycle, the average current and the years on the battery.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import { BATERIAS, PADRAO, calcular, type BateriaId, type Escolhas } from './bateria';
import { SFS, type SF } from './lora';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m49.css';

const INTERVALOS = [1, 5, 15, 30, 60, 240];
const SONOS = [1.5, 3, 20, 50];

export default function OrcamentoDeBateria() {
  const titleId = useId();
  const [e, setE] = useState<Escolhas>(PADRAO);
  const o = calcular(e);
  const muda = (p: Partial<Escolhas>) => setE((x) => ({ ...x, ...p }));

  const total = o.carga.tx + o.carga.rx + o.carga.ativo + o.carga.sono;
  const pct = (x: number) => `${(100 * x) / total}%`;
  const anosTxt =
    o.anos >= 1 ? `${formatNumber(o.anos, 1)} anos` : `${formatNumber(o.anos * 12, 1)} meses`;
  const estado = o.anos >= 5 ? 'ok' : o.anos >= 1 ? 'warn' : 'danger';
  const maior = (
    [
      ['a transmissão', o.carga.tx],
      ['a recepção', o.carga.rx],
      ['o sensor e o processador acordados', o.carga.ativo],
      ['o sono', o.carga.sono],
    ] as const
  ).reduce((a, b) => (b[1] > a[1] ? b : a));

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Orçamento de energia</p>
        <h3 className="lw__title" id={titleId}>
          A bateria durando meses ou anos
        </h3>
        <p className="lw__lead">
          Um sensor de solo em classe A, com correntes típicas de um rádio da família SX126x e de um
          microcontrolador de baixo consumo. Mude uma coisa de cada vez.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Intervalo entre envios</span>
            <select
              value={e.intervaloMin}
              onChange={(x) => muda({ intervaloMin: Number(x.target.value) })}
            >
              {INTERVALOS.map((i) => (
                <option key={i} value={i}>
                  {i < 60 ? `${i} min` : `${i / 60} h`}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Fator de espalhamento</span>
            <select value={e.sf} onChange={(x) => muda({ sf: Number(x.target.value) as SF })}>
              {SFS.map((s) => (
                <option key={s} value={s}>
                  SF{s}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Potência de transmissão</span>
            <select
              value={e.potencia}
              onChange={(x) => muda({ potencia: Number(x.target.value) as 14 | 20 })}
            >
              <option value={14}>14 dBm (45 mA)</option>
              <option value={20}>20 dBm (118 mA)</option>
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Corrente em sono</span>
            <select value={e.sonoUa} onChange={(x) => muda({ sonoUa: Number(x.target.value) })}>
              {SONOS.map((s) => (
                <option key={s} value={s}>
                  {formatNumber(s, 1)} µA
                  {s >= 20 ? ' (regulador ou divisor gastando)' : ''}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Bateria</span>
            <select
              value={e.bateria}
              onChange={(x) => muda({ bateria: x.target.value as BateriaId })}
            >
              {BATERIAS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nome}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__check">
            <input
              type="checkbox"
              checked={e.confirmada}
              onChange={(x) => muda({ confirmada: x.target.checked })}
            />
            Mensagem confirmada (pede ACK)
          </label>
        </div>
        <label className="lw__range">
          <span className="lw__range-head">
            <span>Bytes da aplicação</span>
            <output className="emb__mono">{e.bytes} B</output>
          </span>
          <input
            type="range"
            min={1}
            max={51}
            value={e.bytes}
            onChange={(x) => muda({ bytes: Number(x.target.value) })}
          />
        </label>
        <div>
          <div
            className="emb__bar"
            role="img"
            aria-label={`Carga por ciclo: a maior parte vai para ${maior[0]}`}
          >
            <span className="emb__seg-danger" style={{ width: pct(o.carga.tx) }} />
            <span className="emb__seg-a" style={{ width: pct(o.carga.rx) }} />
            <span className="emb__seg-c" style={{ width: pct(o.carga.ativo) }} />
            <span className="emb__seg-b" style={{ width: pct(o.carga.sono) }} />
          </div>
          <p className="emb__legend">
            <span>
              <i className="emb__seg-danger" /> transmissão {formatNumber(o.carga.tx / 1000, 1)} mC
            </span>
            <span>
              <i className="emb__seg-a" /> recepção {formatNumber(o.carga.rx / 1000, 2)} mC
            </span>
            <span>
              <i className="emb__seg-c" /> acordado {formatNumber(o.carga.ativo / 1000, 2)} mC
            </span>
            <span>
              <i className="emb__seg-b" /> sono {formatNumber(o.carga.sono / 1000, 1)} mC
            </span>
          </p>
        </div>
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Tempo no ar</span>
            <strong>{formatNumber(o.toa * 1000, 1)} ms</strong>
          </p>
          <p className="emb__tile">
            <span>Corrente média</span>
            <strong data-media>{formatNumber(o.mediaUa, 1)} µA</strong>
          </p>
          <p className={`emb__tile ${o.arPorDia > 30 ? 'emb__tile--warn' : ''}`}>
            <span>Tempo no ar por dia</span>
            <strong>{formatNumber(o.arPorDia, 1)} s</strong>
          </p>
          <p className={`emb__tile emb__tile--${estado}`}>
            <span>Duração estimada</span>
            <strong data-anos={o.anos.toFixed(1)}>{anosTxt}</strong>
          </p>
        </div>
        <p className={`lw__status lw__status--${estado}`} aria-live="polite">
          <span className="lw__status-dot" aria-hidden="true" />
          {o.limitadoPor === 'validade'
            ? 'A carga daria para mais tempo, mas a química da bateria envelhece antes: o limite é a validade.'
            : `Quem mais gasta é ${maior[0]}.`}
          {o.arPorDia > 30
            ? ' Passa dos 30 s de ar por dia da rede comunitária The Things Network.'
            : ''}
        </p>
      </div>
    </section>
  );
}
