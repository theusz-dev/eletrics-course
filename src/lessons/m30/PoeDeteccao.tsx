/*
 * Lesson 30.4: plug a device into a PoE source and see what happens. The
 * standard switch asks first; a passive injector does not.
 */
import { useId, useState } from 'react';
import { connect, DEVICES, SOURCES, type Device, type Source } from './poe';
import '../m00/widget.css';
import './m30.css';

export default function PoeDeteccao() {
  const titleId = useId();
  const [source, setSource] = useState<Source>('ativo');
  const [device, setDevice] = useState<Device>('camera-poe');
  const [plugged, setPlugged] = useState(false);
  const o = connect(source, device);
  const cls =
    o.result === 'liga'
      ? 'lw__status--ok'
      : o.result === 'queima'
        ? 'lw__status--danger'
        : 'lw__status--warn';
  const title = {
    liga: 'Liga.',
    'so-dados': 'Só dados.',
    'nao-liga': 'Não liga.',
    queima: 'Queima.',
  }[o.result];

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">PoE</p>
        <h3 className="lw__title" id={titleId}>
          Quem pergunta antes de ligar
        </h3>
        <p className="lw__lead">
          Escolha a fonte de PoE e o aparelho, ligue o cabo e veja o que acontece nos pares.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Fonte</legend>
          <div className="lw__choices lw__choices--stack">
            {(Object.keys(SOURCES) as Source[]).map((s) => (
              <label key={s} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-fonte`}
                  checked={source === s}
                  onChange={() => {
                    setSource(s);
                    setPlugged(false);
                  }}
                />
                {SOURCES[s]}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="lw__group">
          <legend className="lw__legend">Aparelho na outra ponta</legend>
          <div className="lw__choices lw__choices--stack">
            {(Object.keys(DEVICES) as Device[]).map((d) => (
              <label key={d} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-aparelho`}
                  checked={device === d}
                  onChange={() => {
                    setDevice(d);
                    setPlugged(false);
                  }}
                />
                {DEVICES[d]}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            onClick={() => setPlugged(true)}
          >
            Ligar o cabo
          </button>
        </div>
        <div role="status">
          {plugged && (
            <div className={`lw__status ${cls}`} data-poe={o.result}>
              <p>
                <strong>{title}</strong> Tensão nos pares: <span data-tensao>{o.volts} V</span>.
              </p>
              <p>{o.message}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
