/*
 * Lesson 39.4: a microcontroller pin driving loads, and receiving a 5 V
 * signal. Pick the load and the driver (or the input protection) and see the
 * pin current against the datasheet limits. Model in pinos.ts.
 */
import { useId, useState } from 'react';
import { formatNumber, formatSI } from '../m00/formato';
import { CircuitoDeEntrada, CircuitoDeSaida } from './CircuitoDoPino';
import {
  CARGAS,
  DRIVERS,
  ENTRADAS,
  I_INJETADA_MAX,
  I_MAXIMA,
  I_RECOMENDADA,
  acionar,
  entrada5V,
  type Carga,
  type Driver,
  type Entrada,
  type Veredito,
} from './pinos';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m39.css';

const R_LED = [0, 100, 330, 1000] as const;

const STATUS: Record<Veredito, string> = {
  ok: 'lw__status--ok',
  alerta: 'lw__status--warn',
  queima: 'lw__status--danger',
  'nao-funciona': 'lw__status--danger',
};
const TILE: Record<Veredito, string> = {
  ok: 'emb__tile--ok',
  alerta: 'emb__tile--warn',
  queima: 'emb__tile--danger',
  'nao-funciona': 'emb__tile--warn',
};

const fmtR = (r: number) => (r === 0 ? 'sem resistor' : formatSI(r, 'Ω'));

export default function PinoNoLimite() {
  const id = useId();
  const [modo, setModo] = useState<'saida' | 'entrada'>('saida');
  const [carga, setCarga] = useState<Carga>('led');
  const [driver, setDriver] = useState<Driver>('direto');
  const [rLed, setRLed] = useState<number>(0);
  const [diodo, setDiodo] = useState(false);
  const [entrada, setEntrada] = useState<Entrada>('direto');

  const s = acionar(carga, driver, rLed, diodo);
  const e = entrada5V(entrada);

  return (
    <section className="lw not-prose" aria-labelledby={`${id}-t`}>
      <div className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 className="lw__title" id={`${id}-t`}>
          Um pino no limite
        </h3>
        <p className="lw__lead">
          Um pino de 3,3 V entrega poucos miliampères. Veja o que acontece quando ele tenta acionar
          cargas de verdade, e quando recebe um sinal de 5 V.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__tabs" role="group" aria-label="Sentido do pino">
          <button
            type="button"
            className="lw__btn"
            aria-pressed={modo === 'saida'}
            onClick={() => setModo('saida')}
          >
            Saída: acionar uma carga
          </button>
          <button
            type="button"
            className="lw__btn"
            aria-pressed={modo === 'entrada'}
            onClick={() => setModo('entrada')}
          >
            Entrada: sinal de 5 V
          </button>
        </div>

        {modo === 'saida' ? (
          <>
            <div className="lw__controls lw__controls--cols">
              <label className="lw__field">
                <span className="lw__legend">Carga</span>
                <select value={carga} onChange={(ev) => setCarga(ev.target.value as Carga)}>
                  {(Object.keys(CARGAS) as Carga[]).map((k) => (
                    <option key={k} value={k}>
                      {CARGAS[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="lw__field">
                <span className="lw__legend">Como ligar</span>
                <select value={driver} onChange={(ev) => setDriver(ev.target.value as Driver)}>
                  {(Object.keys(DRIVERS) as Driver[]).map((k) => (
                    <option key={k} value={k}>
                      {DRIVERS[k]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {carga === 'led' && (
              <fieldset className="lw__group">
                <legend className="lw__legend">Resistor do LED</legend>
                <div className="lw__choices">
                  {R_LED.map((r) => (
                    <label key={r} className="lw__choice">
                      <input
                        type="radio"
                        name={`${id}-r`}
                        checked={rLed === r}
                        onChange={() => setRLed(r)}
                      />
                      {fmtR(r)}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {carga === 'rele' && (
              <label className="lw__check">
                <input
                  type="checkbox"
                  checked={diodo}
                  onChange={(ev) => setDiodo(ev.target.checked)}
                />
                Diodo de roda livre na bobina
              </label>
            )}
            <CircuitoDeSaida
              carga={carga}
              driver={driver}
              rLed={rLed === 0 ? null : fmtR(rLed)}
              diodo={diodo}
              funciona={s.funciona}
              veredito={s.veredito}
            />
            <div className="emb__tiles">
              <p
                className={`emb__tile ${s.iPino > I_MAXIMA ? 'emb__tile--danger' : s.iPino > I_RECOMENDADA ? 'emb__tile--warn' : 'emb__tile--ok'}`}
              >
                <span>Corrente no pino</span>
                <strong data-ipino>{s.iPino === 0 ? 'quase 0' : formatSI(s.iPino, 'A')}</strong>
              </p>
              <p className="emb__tile">
                <span>Corrente na carga</span>
                <strong>{s.iCarga === 0 ? '0' : formatSI(s.iCarga, 'A')}</strong>
              </p>
              <p className={`emb__tile ${s.funciona ? 'emb__tile--ok' : 'emb__tile--warn'}`}>
                <span>A carga funciona?</span>
                <strong data-funciona={s.funciona ? 'sim' : 'nao'}>
                  {s.funciona ? 'Sim' : 'Não'}
                </strong>
              </p>
              <p className={`emb__tile ${s.pChave > 1 ? 'emb__tile--danger' : ''}`}>
                <span>Potência na chave</span>
                <strong>{s.pChave === 0 ? '—' : formatSI(s.pChave, 'W')}</strong>
              </p>
            </div>
            <p
              className={`lw__status ${STATUS[s.veredito]}`}
              aria-live="polite"
              data-veredito={s.veredito}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {s.texto}
            </p>
            <p className="lw__note">
              Limites típicos de um pino: {formatSI(I_RECOMENDADA, 'A')} com o nível garantido,{' '}
              {formatSI(I_MAXIMA, 'A')} de máximo absoluto. Confira os do seu chip na folha de
              dados.
            </p>
          </>
        ) : (
          <>
            <fieldset className="lw__group">
              <legend className="lw__legend">Sensor de 5 V ligado num pino de 3,3 V</legend>
              <div className="lw__choices">
                {(Object.keys(ENTRADAS) as Entrada[]).map((k) => (
                  <label key={k} className="lw__choice">
                    <input
                      type="radio"
                      name={`${id}-e`}
                      checked={entrada === k}
                      onChange={() => setEntrada(k)}
                    />
                    {ENTRADAS[k]}
                  </label>
                ))}
              </div>
            </fieldset>
            <CircuitoDeEntrada entrada={entrada} veredito={e.veredito} />
            <div className="emb__tiles">
              <p className={`emb__tile ${TILE[e.veredito]}`}>
                <span>Corrente no diodo de proteção</span>
                <strong data-injetada>
                  {e.iInjetada === 0 ? '0' : formatSI(e.iInjetada, 'A')}
                </strong>
              </p>
              <p className="emb__tile">
                <span>Tensão no pino</span>
                <strong>{formatNumber(e.vPino, 2)} V</strong>
              </p>
            </div>
            <p
              className={`lw__status ${STATUS[e.veredito]}`}
              aria-live="polite"
              data-veredito-entrada={e.veredito}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {e.texto}
            </p>
            <p className="lw__note">
              Limite típico de corrente injetada num pino: {formatSI(I_INJETADA_MAX, 'A')}. Pinos
              marcados como tolerantes a 5 V (FT, na tabela de pinos) aceitam 5 V direto.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
