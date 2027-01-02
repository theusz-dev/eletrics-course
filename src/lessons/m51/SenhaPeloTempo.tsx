/*
 * Lesson 51.8: a PIN check that leaks through time. Try codes and read the
 * answer time, or let the timing attack find the PIN digit by digit; then
 * switch to the constant-time compare.
 */
import { useId, useState, type FormEvent } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { CONSTANTE_C, INGENUO_C, atacar, medir, type Ataque, type Medida } from './tempo';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m51.css';

const MAX_US = 3.6;
const fmt = (us: number) => `${us.toFixed(2).replace('.', ',')} µs`;

function Barras({ medidas, destaque }: { medidas: readonly Medida[]; destaque?: string }) {
  return (
    <div className="m51__bars">
      {medidas.map((m, i) => (
        <div
          key={`${m.palpite}-${i}`}
          className={`m51__bar ${m.palpite === destaque ? 'm51__bar--top' : ''}`}
          aria-label={`${m.palpite}: ${fmt(m.us)}`}
        >
          <span>{m.palpite}</span>
          <span style={{ width: `${Math.min(100, (m.us / MAX_US) * 100)}%` }} />
          <span>{fmt(m.us)}</span>
        </div>
      ))}
    </div>
  );
}

export default function SenhaPeloTempo({ poster }: { poster?: string }) {
  const titleId = useId();
  const inputId = useId();
  const [constante, setConstante] = useState(false);
  const [texto, setTexto] = useState('');
  const [hist, setHist] = useState<Medida[]>([]);
  const [ataque, setAtaque] = useState<Ataque | null>(null);

  function testar(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{4}$/.test(texto)) return;
    setAtaque(null);
    setHist((h) => [medir(texto, constante), ...h].slice(0, 8));
  }

  const ultimo = hist[0];
  const aberta = ataque ? ataque.acertou : !!ultimo?.ok;
  const mostrador = ataque ? ataque.descoberto : texto || (ultimo?.palpite ?? '');

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Canal lateral</p>
        <h3 className="lw__title" id={titleId}>
          A senha que vaza pelo tempo
        </h3>
        <p className="lw__lead">
          O teclado da fechadura confere um código de 4 dígitos. Você não sabe o código, mas mede
          quanto tempo a fechadura leva para dizer não.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="smart-lock"
          props={{
            open: aberta,
            light: aberta ? 'verde' : ataque || ultimo ? 'vermelha' : 'azul',
            display: mostrador,
          }}
          label="Porta com a fechadura"
          description={
            aberta
              ? `O código ${mostrador} abriu a porta.`
              : `A porta está fechada.${mostrador ? ` O mostrador diz ${mostrador}.` : ''}`
          }
          poster={poster}
          caption={
            aberta
              ? 'Porta aberta: o código foi descoberto.'
              : 'Porta fechada. Digite um código ou rode o ataque.'
          }
        />
        <label className="lw__check">
          <input
            type="checkbox"
            checked={constante}
            onChange={(e) => {
              setConstante(e.target.checked);
              setHist([]);
              setAtaque(null);
            }}
          />
          Comparação em tempo constante
        </label>
        <form className="lw__controls" onSubmit={testar}>
          <label className="lw__field" htmlFor={inputId}>
            <span className="lw__legend">Código de 4 dígitos</span>
            <input
              id={inputId}
              type="text"
              inputMode="numeric"
              pattern="[0-9]{4}"
              maxLength={4}
              value={texto}
              autoComplete="off"
              onChange={(e) => {
                setTexto(e.target.value.replace(/\D/g, ''));
                setAtaque(null);
              }}
            />
          </label>
          <div className="emb__tabs">
            <button type="submit" className="lw__btn lw__btn--primary">
              Testar o código
            </button>
            <button type="button" className="lw__btn" onClick={() => setAtaque(atacar(constante))}>
              Ataque automático pelo tempo
            </button>
          </div>
        </form>
        {ultimo && (
          <p
            className={`lw__status ${ultimo.ok ? 'lw__status--ok' : ''}`}
            aria-live="polite"
            data-tempo={ultimo.us}
          >
            <span className="lw__status-dot" aria-hidden="true" />
            {ultimo.palpite}: {ultimo.ok ? 'código certo, porta aberta' : 'código errado'} em{' '}
            {fmt(ultimo.us)}.
          </p>
        )}
        {hist.length > 0 && <Barras medidas={hist} />}
        {ataque && (
          <>
            <div className="m51__grid2">
              {ataque.rodadas.map((r) => (
                <div key={r.posicao} className="emb__tile">
                  <span>
                    Dígito {r.posicao + 1}:{' '}
                    {r.medidas.some((m) => m.ok)
                      ? 'os tempos empatam, e a porta abriu com o'
                      : 'o mais lento foi o'}{' '}
                    <b>{r.escolhido}</b>
                  </span>
                  <Barras
                    medidas={r.medidas}
                    destaque={r.medidas.find((m) => m.palpite[r.posicao] === r.escolhido)?.palpite}
                  />
                </div>
              ))}
            </div>
            <p
              className={`lw__status ${ataque.acertou ? 'lw__status--danger' : 'lw__status--ok'}`}
              aria-live="polite"
              data-ataque={ataque.acertou ? 'acertou' : 'errou'}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {ataque.acertou
                ? `Código descoberto: ${ataque.descoberto}, em ${ataque.tentativas} tentativas em vez de até 10.000.`
                : `O ataque chutou ${ataque.descoberto} e errou: todas as respostas levam o mesmo tempo, e o que sobra é ruído.`}
            </p>
          </>
        )}
        <CodeListing
          code={constante ? CONSTANTE_C : INGENUO_C}
          label={
            constante ? 'Comparação em tempo constante' : 'Comparação que sai no primeiro erro'
          }
          bad={constante ? [] : [3, 4]}
        />
        <p className="lw__note">
          Tempos ilustrativos de um microcontrolador lento, com uma pequena variação de medida. Num
          ataque real, o atacante repete cada palpite muitas vezes e tira a média.
        </p>
      </div>
    </section>
  );
}
