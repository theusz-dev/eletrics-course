/*
 * Lesson 39.2: the 3,3 V rail on the scope while the Wi-Fi transmits. Pick
 * the USB cable and the capacitor next to the chip, and see whether the
 * voltage stays above the brown-out level. Model in alimentacao.ts.
 */
import { useId, useMemo, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import {
  BROWNOUT,
  CABOS,
  CAPACITORES,
  I_BASE,
  I_TX,
  logSerial,
  simular,
  type Cabo,
  type Capacitor,
} from './alimentacao';
import LogSerial from './LogSerial';
import TelaDeOsciloscopio, { CH1, CH2 } from './TelaDeOsciloscopio';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m39.css';

export default function QuedaDoWifi() {
  const id = useId();
  const [cabo, setCabo] = useState<Cabo>('longo');
  const [cap, setCap] = useState<Capacitor>(10);
  const r = useMemo(() => simular(cabo, cap), [cabo, cap]);
  const reset = r.brownout !== null;

  const label = `Osciloscópio: tensão de 3,3 V na placa e corrente do chip durante uma transmissão de Wi-Fi. Mínimo de ${formatNumber(r.vMin, 2)} V${reset ? ', abaixo do limite de brown-out: a placa reiniciou' : ''}.`;

  return (
    <section className="lw not-prose" aria-labelledby={`${id}-t`}>
      <div className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 className="lw__title" id={`${id}-t`}>
          O Wi-Fi transmite e a placa reinicia
        </h3>
        <p className="lw__lead">
          Canal 1: a tensão de 3,3 V junto do chip. Canal 2: a corrente, que salta de{' '}
          {formatSI(I_BASE, 'A')} para {formatSI(I_TX, 'A')} enquanto o rádio transmite. Troque o
          cabo e o capacitor e veja se a tensão passa da linha vermelha.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <fieldset className="lw__group">
            <legend className="lw__legend">Cabo USB</legend>
            <div className="lw__choices lw__choices--stack">
              {(Object.keys(CABOS) as Cabo[]).map((k) => (
                <label key={k} className="lw__choice">
                  <input
                    type="radio"
                    name={`${id}-cabo`}
                    checked={cabo === k}
                    onChange={() => setCabo(k)}
                  />
                  {CABOS[k].label}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="lw__group">
            <legend className="lw__legend">Capacitor junto do chip</legend>
            <div className="lw__choices">
              {CAPACITORES.map((c) => (
                <label key={c} className="lw__choice">
                  <input
                    type="radio"
                    name={`${id}-cap`}
                    checked={cap === c}
                    onChange={() => setCap(c)}
                  />
                  {c} µF
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <TelaDeOsciloscopio
          label={label}
          tDiv={100e-6}
          t0={0}
          traces={[
            {
              id: 'v',
              label: 'CH1',
              color: CH1,
              perDiv: 0.2,
              zeroDiv: 2 - 3.3 / 0.2,
              points: r.pontos.map((p) => [p.t, p.v] as const),
            },
            {
              id: 'i',
              label: 'CH2',
              color: CH2,
              unit: 'A',
              perDiv: 0.2,
              zeroDiv: -4,
              points: r.pontos.map((p) => [p.t, p.i] as const),
            },
          ]}
          lines={[{ traceId: 'v', value: BROWNOUT, label: 'brown-out 2,43 V' }]}
          status="CH1 acoplado em CC"
        />

        <div className="emb__tiles">
          <p className={`emb__tile ${reset ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Tensão mínima</span>
            <strong data-vmin>
              {reset ? `< ${formatNumber(BROWNOUT, 2)} V` : `${formatNumber(r.vMin, 2)} V`}
            </strong>
          </p>
          <p className="emb__tile">
            <span>Queda estimada ΔI·τ/C</span>
            <strong>{formatNumber(r.quedaEstimada, 2)} V</strong>
          </p>
          <p className={`emb__tile ${reset ? 'emb__tile--danger' : 'emb__tile--ok'}`}>
            <span>Resultado</span>
            <strong data-reset={reset ? 'sim' : 'nao'}>
              {reset ? 'Reiniciou' : 'Continua rodando'}
            </strong>
          </p>
        </div>

        <LogSerial lines={logSerial(r)} label="Serial da placa" />
        <p className="lw__note">
          Modelo simplificado: o caminho até a fonte (cabo, conector e regulador) demora um tempo τ
          para acompanhar o salto de corrente ({formatSI(CABOS[cabo].tau, 's')} com este cabo), e
          nesse tempo quem entrega a corrente é o capacitor.
        </p>
      </div>
    </section>
  );
}
