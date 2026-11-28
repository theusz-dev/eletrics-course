/*
 * Lesson 17.7: wire the DIY smart lamp (ESP32, relay module and a 5 V
 * supply in one box) one wire at a time, then switch the breaker on. The
 * result is the worst thing the wiring does: a short, a burned board, a
 * live socket, or a lamp that does not obey. When it works, the lamp
 * answers the app and the wall switch. Logic in ./montagem-esp32.ts.
 */
import { useId, useState } from 'react';
import { ANSWER, STEPS, outcomeOf, test, type Outcome, type Picks } from './montagem-esp32';
import '../m00/widget.css';
import './m17.css';

const RESULT: Record<Outcome, string> = {
  ok: 'Funciona: a lâmpada obedece ao aplicativo e ao interruptor, e o soquete apagado fica sem fase.',
  'nao-funciona': 'Nada queimou, mas a lâmpada não obedece como devia. Veja os fios marcados.',
  choque: 'Parece funcionar, mas há risco de choque. Veja os fios marcados.',
  queima: 'Cheiro de queimado: a ESP32 recebeu tensão demais.',
  curto: 'Estalo e o disjuntor desarma: há um curto entre a fase e o neutro.',
};

export default function MontarLampadaEsp32() {
  const id = useId();
  const [picks, setPicks] = useState<Picks>({});
  const [tested, setTested] = useState<Outcome | undefined>();
  const [lamp, setLamp] = useState(false);
  const complete = STEPS.every((s) => picks[s.id] !== undefined);
  const pick = (step: string, choice: string) => {
    setPicks((o) => ({ ...o, [step]: choice }));
    setTested(undefined);
    setLamp(false);
  };
  const lit = tested === 'ok' && lamp;

  return (
    <section className="lw esp-lampada" aria-labelledby={`${id}-titulo`}>
      <header className="lw__head">
        <p className="lw__kicker">Montagem</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          Ligue a caixinha da lâmpada inteligente
        </h3>
        <p className="lw__lead">
          Escolha onde termina cada fio. Depois ligue o disjuntor e veja o que acontece.
        </p>
      </header>
      <div className="lw__body m17-duas">
        <div className="lw__controls">
          {STEPS.map((s) => {
            const o = tested ? outcomeOf(s, picks[s.id]) : undefined;
            return (
              <fieldset key={s.id} className="lw__group esp-lampada__fio" data-outcome={o}>
                <legend className="lw__legend">
                  <span className={`esp-lampada__lado esp-lampada__lado--${s.side}`}>
                    {s.side === 'rede' ? 'Rede' : 'Baixa tensão'}
                  </span>{' '}
                  {s.from} vai a:
                </legend>
                <div className="lw__choices">
                  {s.choices.map((c) => (
                    <label key={c.id} className="lw__choice">
                      <input
                        type="radio"
                        name={`${id}-${s.id}`}
                        checked={picks[s.id] === c.id}
                        onChange={() => pick(s.id, c.id)}
                      />
                      {c.label}
                    </label>
                  ))}
                </div>
                {tested && o !== 'ok' && (
                  <p className="esp-lampada__porque">
                    {s.choices.find((c) => c.id === picks[s.id])!.why}
                  </p>
                )}
              </fieldset>
            );
          })}
        </div>
        <div className="lw__output esp-lampada__saida" aria-live="polite">
          <svg
            className="esp-lampada__desenho"
            viewBox="0 0 120 150"
            data-lit={lit}
            data-outcome={tested}
            role="img"
            aria-label={lit ? 'Lâmpada acesa.' : 'Lâmpada apagada.'}
          >
            <circle className="esp-lampada__halo" cx="60" cy="55" r="52" />
            <path
              className="esp-lampada__bulbo"
              d="M60 15c-22 0-38 16-38 37 0 14 8 24 16 31 4 4 5 9 5 14h34c0-5 1-10 5-14 8-7 16-17 16-31 0-21-16-37-38-37z"
            />
            <path className="esp-lampada__filamento" d="M47 95 L52 60 L60 72 L68 60 L73 95" />
            <rect className="esp-lampada__rosca" x="42" y="99" width="36" height="22" rx="3" />
            <path
              className="esp-lampada__fumaca"
              d="M30 140c6-10-6-14 0-24M60 140c6-10-6-14 0-24M90 140c6-10-6-14 0-24"
            />
          </svg>
          <div className="esp-lampada__botoes">
            <button
              type="button"
              className="lw__btn lw__btn--primary"
              disabled={!complete}
              onClick={() => {
                setTested(test(picks));
                setLamp(false);
              }}
            >
              Ligar o disjuntor
            </button>
            {tested === 'ok' && (
              <>
                <button type="button" className="lw__btn" onClick={() => setLamp((v) => !v)}>
                  Tocar no aplicativo
                </button>
                <button type="button" className="lw__btn" onClick={() => setLamp((v) => !v)}>
                  Mudar o interruptor
                </button>
              </>
            )}
            <button
              type="button"
              className="lw__btn"
              onClick={() => {
                setPicks(ANSWER);
                setTested(undefined);
              }}
            >
              Mostrar a ligação certa
            </button>
          </div>
          {!complete && (
            <p className="lw__note">Faltam fios: escolha o fim de todos para testar.</p>
          )}
          {tested && (
            <p
              className={
                tested === 'ok' ? 'lw__note esp-lampada__ok' : 'lw__status lw__status--warn'
              }
            >
              {tested !== 'ok' && <span className="lw__status-dot" aria-hidden="true" />}
              {RESULT[tested]}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
