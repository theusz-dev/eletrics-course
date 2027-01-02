/*
 * Lesson 52.6: reconstruct the serial protocol of the board from the strings
 * and the command table in the binary, then confirm every limit by talking
 * to the board.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import SerialTerminal, { type TermLine } from '../embarcados/SerialTerminal';
import {
  PERGUNTAS_PROTOCOLO,
  STRINGS_RODATA,
  STRUCT_CANAIS,
  TABELA,
  TABELA_ENDERECO,
  conferir,
  placaNova,
  responder,
  textoEm,
  type Placa,
} from './protocolo';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m52.css';

const hex = (n: number) => `0x${n.toString(16).toUpperCase().padStart(8, '0')}`;

export default function ProtocoloSemCodigo() {
  const titleId = useId();
  const [struct, setStruct] = useState(false);
  const [placa, setPlaca] = useState<Placa>(placaNova);
  const [resp, setResp] = useState<Record<string, string>>({});
  const res = conferir(
    Object.fromEntries(
      Object.entries(resp).map(([k, v]) => [k, v.trim() === '' ? undefined : Number(v)]),
    ),
  );
  const certos = res.filter((r) => r.certo).length;

  function onLine(line: string): TermLine[] {
    const s = responder(line, placa);
    setPlaca(s.placa);
    return s.linhas;
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Protocolo sem o código</p>
        <h3 className="lw__title" id={titleId}>
          Reconstrua o protocolo da serial
        </h3>
        <p className="lw__lead">
          O firmware de produção não tem AJUDA. Use as strings e a tabela que o Ghidra mostrou,
          teste cada hipótese no terminal e preencha o documento.
        </p>
      </div>
      <div className="lw__body">
        <div className="emb__scroll" tabIndex={0}>
          <table className="emb__table">
            <caption className="lw__note">Strings em .rodata</caption>
            <thead>
              <tr>
                <th>Endereço</th>
                <th>Texto</th>
              </tr>
            </thead>
            <tbody>
              {STRINGS_RODATA.map((s) => (
                <tr key={s.endereco}>
                  <td className="emb__num">{hex(s.endereco)}</td>
                  <td className="emb__mono">"{s.texto}"</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <label className="lw__check">
          <input type="checkbox" checked={struct} onChange={(e) => setStruct(e.target.checked)} />
          Aplicar a struct {'{'} nome, args, funcao {'}'} em {hex(TABELA_ENDERECO)}
        </label>
        <div className="emb__scroll" tabIndex={0}>
          <table className="emb__table" data-tabela={struct ? 'struct' : 'palavras'}>
            <thead>
              <tr>
                <th>Endereço</th>
                <th>{struct ? 'nome' : '+0'}</th>
                <th>{struct ? 'args' : '+4'}</th>
                <th>{struct ? 'funcao' : '+8'}</th>
              </tr>
            </thead>
            <tbody>
              {TABELA.map((e, i) => (
                <tr key={i}>
                  <td className="emb__num">{hex(TABELA_ENDERECO + i * 12)}</td>
                  <td className="emb__mono">{struct ? `"${textoEm(e.nome)}"` : hex(e.nome)}</td>
                  <td className="emb__mono">{struct ? e.args : hex(e.args)}</td>
                  <td className="emb__mono">
                    {struct ? `FUN_${hex(e.funcao & ~1).slice(2)}` : hex(e.funcao)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {struct && (
          <CodeListing code={STRUCT_CANAIS} label="Struct reconstruída a partir dos acessos" />
        )}

        <SerialTerminal
          label="Terminal serial da placa"
          onLine={onLine}
          intro={[{ kind: 'sys', text: 'Conectado a 115.200 bit/s, 8N1.' }]}
          placeholder="Ex.: STATUS"
        />

        <fieldset className="lw__group">
          <legend className="lw__legend">Documento do protocolo</legend>
          <div className="emb__tiles">
            {PERGUNTAS_PROTOCOLO.map((p, i) => (
              <label key={p.id} className="lw__field">
                <span>{p.texto}</span>
                <input
                  inputMode="numeric"
                  value={resp[p.id] ?? ''}
                  onChange={(e) => setResp((x) => ({ ...x, [p.id]: e.target.value }))}
                  aria-label={p.texto}
                />
                {resp[p.id] && (
                  <small className="lw__note" data-resposta={res[i]!.certo ? 'certa' : 'errada'}>
                    {res[i]!.certo
                      ? `Confirmado. ${p.como}`
                      : 'Ainda não bate com o que a placa faz. Teste no terminal.'}
                  </small>
                )}
              </label>
            ))}
          </div>
        </fieldset>
        <p
          className={`lw__status ${certos === PERGUNTAS_PROTOCOLO.length ? 'lw__status--ok' : ''}`}
          data-confirmados={certos}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {certos} de {PERGUNTAS_PROTOCOLO.length} limites confirmados.
        </p>
      </div>
    </section>
  );
}
