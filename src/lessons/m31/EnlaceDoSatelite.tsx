/*
 * Lesson 31.5: the downlink budget of a small satellite, line by line, from
 * the transmitter to Eb/N0 at the ground station.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  BANDS,
  EXTRA_LOSS_DB,
  RATES,
  REQUIRED_EBN0_DB,
  SAT_ANTENNAS,
  STATIONS,
  dbm,
  downlink,
  type Downlink,
} from './enlace';
import { passDuration } from './orbita';
import '../m00/widget.css';
import './m31.css';

const rateLabel = (r: number) =>
  r >= 1e6
    ? `${formatNumber(r / 1e6, 0)} Mbit/s`
    : r >= 1e3
      ? `${formatNumber(r / 1e3, 1)} kbit/s`
      : `${r} bit/s`;

const db = (v: number) => `${v >= 0 ? '+' : ''}${formatNumber(v, 1)} dB`;

export default function EnlaceDoSatelite() {
  const titleId = useId();
  const [l, setL] = useState<Downlink>({
    band: 'uhf',
    satAntenna: 'dipolo',
    station: 'yagi',
    txW: 1,
    hKm: 500,
    elevationDeg: 10,
    rateBps: 9600,
  });
  const set = (next: Partial<Downlink>) => setL({ ...l, ...next });
  const r = downlink(l);
  const gt = SAT_ANTENNAS.find((a) => a.id === l.satAntenna)!.gainDbi;
  // Data in one overhead pass above 10°, if the link holds all along.
  const megabytes = r.ok ? (l.rateBps * passDuration(l.hKm, 10)) / 8 / 1e6 : 0;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Enlace de descida</p>
        <h3 className="lw__title" id={titleId}>
          Os dados chegam à estação?
        </h3>
        <p className="lw__lead">
          O enlace funciona com folga quando a energia de cada bit passa {REQUIRED_EBN0_DB} dB do
          ruído (Eb/N0) com pelo menos 3 dB de margem. Valores típicos.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Faixa</span>
            <select
              value={l.band}
              onChange={(e) => set({ band: e.target.value as Downlink['band'] })}
            >
              {BANDS.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Antena do satélite</span>
            <select
              value={l.satAntenna}
              onChange={(e) => set({ satAntenna: e.target.value as Downlink['satAntenna'] })}
            >
              {SAT_ANTENNAS.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Estação terrena</span>
            <select
              value={l.station}
              onChange={(e) => set({ station: e.target.value as Downlink['station'] })}
            >
              {STATIONS.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Taxa de dados</span>
            <select value={l.rateBps} onChange={(e) => set({ rateBps: Number(e.target.value) })}>
              {RATES.map((x) => (
                <option key={x} value={x}>
                  {rateLabel(x)}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Potência do transmissor</span>
            <input
              type="range"
              min={0.1}
              max={5}
              step={0.1}
              value={l.txW}
              onChange={(e) => set({ txW: Number(e.target.value) })}
            />
            <output>{formatNumber(l.txW, 1)} W</output>
          </label>
          <label className="lw__group">
            <span className="lw__legend">Elevação do satélite</span>
            <input
              type="range"
              min={5}
              max={90}
              step={1}
              value={l.elevationDeg}
              onChange={(e) => set({ elevationDeg: Number(e.target.value) })}
            />
            <output>{l.elevationDeg}°</output>
          </label>
        </div>
        <ul className="m31__passos" aria-label="Conta do enlace">
          <li>
            <span>Transmissor</span>
            <span>{formatNumber(dbm(l.txW), 1)} dBm</span>
          </li>
          <li>
            <span>Antena do satélite</span>
            <span>{db(gt)}</span>
          </li>
          <li>
            <span>Perda no espaço livre, {formatNumber(r.rangeKm, 0)} km</span>
            <span data-perda>{db(-r.pathLoss)}</span>
          </li>
          <li>
            <span>Polarização, apontamento e atmosfera</span>
            <span>{db(-EXTRA_LOSS_DB)}</span>
          </li>
          <li>
            <span>Antena da estação</span>
            <span>{db(r.stationGain)}</span>
          </li>
          <li>
            <span>
              <strong>Sinal recebido</strong>
            </span>
            <span>
              <strong data-recebido>{formatNumber(r.received, 1)} dBm</strong>
            </span>
          </li>
          <li>
            <span>Ruído por hertz (500 K)</span>
            <span>{formatNumber(r.noiseDensity, 1)} dBm/Hz</span>
          </li>
          <li>
            <span>Taxa de dados, {rateLabel(l.rateBps)}</span>
            <span>{db(-10 * Math.log10(l.rateBps))}</span>
          </li>
          <li>
            <span>
              <strong>Eb/N0</strong>
            </span>
            <span>
              <strong data-ebn0>{formatNumber(r.ebn0, 1)} dB</strong>
            </span>
          </li>
          <li>
            <span>
              <strong>Margem</strong>
            </span>
            <span>
              <strong data-margem>{db(r.margin)}</strong>
            </span>
          </li>
        </ul>
        <div role="status" data-enlace={r.ok ? 'ok' : r.margin >= 0 ? 'limite' : 'falha'}>
          {r.ok ? (
            <p className="lw__status lw__status--ok">
              <strong>Chega</strong>, com {formatNumber(r.margin, 1)} dB de margem. Numa passagem
              alta, sem perder o sinal, dá para baixar uns{' '}
              {formatNumber(megabytes, megabytes < 1 ? 2 : 0)} MB.
            </p>
          ) : r.margin >= 0 ? (
            <p className="lw__status lw__status--warn">
              <strong>No limite.</strong> Chega, mas com erros sempre que a antena balança ou o
              satélite gira.
            </p>
          ) : (
            <p className="lw__status lw__status--danger">
              <strong>Não chega:</strong> faltam {formatNumber(-r.margin, 1)} dB. Antena com mais
              ganho, taxa menor ou esperar o satélite subir mais no céu.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
