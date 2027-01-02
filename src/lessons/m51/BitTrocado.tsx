/*
 * Lesson 51.2: one command to the lock, one flipped bit, five ways to
 * protect it. Flip bits, pick who changed the message and see which
 * protection the lock can trust. SHA-256, HMAC and CRC-32 are computed for
 * real; the signature row follows who holds which key.
 */
import { useId, useMemo, useState } from 'react';
import BitRegister from '../embarcados/BitRegister';
import CodeListing from '../embarcados/CodeListing';
import {
  CENARIOS,
  HMAC_C,
  PROTECOES,
  bitsDiferentes,
  bytes,
  crc32,
  hex,
  hmacSha256,
  receber,
  sha256,
  trocarBit,
  type Cenario,
} from './cripto';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m51.css';

const ORIGINAL = bytes('ABRIR 1');
const CHAVE = bytes('segredo-da-fechadura');
const show = (b: number) => (b === 32 ? '␣' : b > 32 && b < 127 ? String.fromCharCode(b) : '·');
const texto = (m: Uint8Array) => Array.from(m, (b) => (b === 32 ? ' ' : show(b))).join('');

function Hex({ a, b, label }: { a: string; b: string; label: string }) {
  return (
    <p className="m51__hex" aria-label={label}>
      {Array.from(b, (c, i) => (c === a[i] ? c : <mark key={i}>{c}</mark>))}
    </p>
  );
}

export default function BitTrocado() {
  const titleId = useId();
  const [msg, setMsg] = useState<Uint8Array>(() => trocarBit(ORIGINAL, 6, 1));
  const [byte, setByte] = useState(6);
  const [cen, setCen] = useState<Cenario>('ruido');
  const [contador, setContador] = useState(false);

  const h0 = useMemo(() => hex(sha256(ORIGINAL)), []);
  const h1 = useMemo(() => hex(sha256(msg)), [msg]);
  const diffBits = useMemo(() => bitsDiferentes(sha256(ORIGINAL), sha256(msg)), [msg]);
  const c0 = crc32(ORIGINAL).toString(16).padStart(8, '0');
  const c1 = crc32(msg).toString(16).padStart(8, '0');
  const m0 = useMemo(() => hex(hmacSha256(CHAVE, ORIGINAL)).slice(0, 16), []);
  const m1 = useMemo(() => hex(hmacSha256(CHAVE, msg)).slice(0, 16), [msg]);
  const trocados = bitsDiferentes(ORIGINAL, msg);
  const semTroca = trocados === 0 && cen !== 'reenvio';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Criptografia</p>
        <h3 className="lw__title" id={titleId}>
          A mensagem com um bit trocado
        </h3>
        <p className="lw__lead">
          O aplicativo manda <code>ABRIR 1</code> para a fechadura. Troque bits da mensagem e veja o
          que cada proteção anexada consegue perceber.
        </p>
      </div>
      <div className="lw__body">
        <div className="m51__bytes" role="group" aria-label="Bytes da mensagem">
          {Array.from(msg, (b, i) => (
            <button
              key={i}
              type="button"
              className={`m51__byte ${b !== ORIGINAL[i] ? 'm51__byte--changed' : ''}`}
              aria-pressed={byte === i}
              aria-label={`Byte ${i}: ${show(b)}`}
              onClick={() => setByte(i)}
            >
              <small>[{i}]</small>
              {show(b)}
            </button>
          ))}
        </div>
        <BitRegister
          value={msg[byte]!}
          bits={8}
          label={`Bits do byte ${byte}`}
          changed={msg[byte]! ^ ORIGINAL[byte]!}
          onToggle={(n) => setMsg((m) => trocarBit(m, byte, n))}
        />
        <div className="emb__tabs">
          <button type="button" className="lw__btn" onClick={() => setMsg(ORIGINAL.slice())}>
            Desfazer as trocas
          </button>
        </div>
        <div className="m51__grid2">
          <div className="emb__tile">
            <span>Mensagem que chega</span>
            <strong data-mensagem>{texto(msg)}</strong>
            <span>
              {trocados} {trocados === 1 ? 'bit trocado' : 'bits trocados'} de {msg.length * 8}
            </span>
          </div>
          <div className="emb__tile">
            <span>CRC-32: antes e depois</span>
            <strong>
              {c0} → {c1}
            </strong>
          </div>
          <div className="emb__tile">
            <span>HMAC-SHA-256 (16 primeiros dígitos), só com a chave</span>
            <strong>
              {m0}… → {m1}…
            </strong>
          </div>
        </div>
        <div className="emb__tile">
          <span>SHA-256 da original</span>
          <p className="m51__hex">{h0}</p>
          <span>
            SHA-256 da que chega: <b data-bits-hash>{diffBits}</b> de 256 bits diferentes
          </span>
          <Hex a={h0} b={h1} label="SHA-256 da mensagem que chega" />
        </div>
        <fieldset className="lw__group">
          <legend className="lw__legend">Quem mexeu</legend>
          <div className="lw__choices lw__choices--stack">
            {CENARIOS.map((c) => (
              <label key={c.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${titleId}-cen`}
                  checked={cen === c.id}
                  onChange={() => setCen(c.id)}
                />
                {c.nome}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="lw__note">{CENARIOS.find((c) => c.id === cen)!.texto}</p>
        <label className="lw__check">
          <input
            type="checkbox"
            checked={contador}
            onChange={(e) => setContador(e.target.checked)}
          />
          A mensagem leva um contador que só cresce
        </label>
        {semTroca ? (
          <p className="lw__status lw__status--warn">
            <span className="lw__status-dot" aria-hidden="true" />
            Troque pelo menos um bit acima para ver o efeito.
          </p>
        ) : (
          <div className="emb__scroll" tabIndex={0} aria-label="O que a fechadura faz">
            <table className="emb__table">
              <thead>
                <tr>
                  <th scope="col">Proteção</th>
                  <th scope="col">Anexo</th>
                  <th scope="col">A fechadura</th>
                  <th scope="col">Por quê</th>
                </tr>
              </thead>
              <tbody>
                {PROTECOES.map((p) => {
                  const v = receber(p.id, cen, contador);
                  return (
                    <tr key={p.id} data-veredito={p.id} data-aceita={v.aceita ? 'sim' : 'nao'}>
                      <th scope="row">{p.nome}</th>
                      <td>{p.anexo}</td>
                      <td>
                        <span className={`m51__chip m51__chip--${v.certo ? 'baixo' : 'alto'}`}>
                          {v.aceita ? 'Executa' : 'Recusa'}
                        </span>
                      </td>
                      <td>{v.porque}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <CodeListing code={HMAC_C} label="Conferir o HMAC e o contador em C" />
      </div>
    </section>
  );
}
