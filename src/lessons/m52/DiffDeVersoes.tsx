/*
 * Lesson 52.7: versions 1.3 and 1.4 of the board firmware. A byte diff
 * flags almost everything; a function diff that ignores addresses shows the
 * one function that changed, and the decompiled code shows the fix.
 */
import { useId, useMemo, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import { LINHAS_NOVAS, RECEBER_13, RECEBER_14, diffBytes, diffFuncoes, type Estado } from './diff';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m52.css';

const hex = (n: number) => `0x${n.toString(16).toUpperCase().padStart(8, '0')}`;
const ESTADOS: Record<Estado, string> = {
  igual: 'igual',
  'so-enderecos': 'só endereços',
  mudou: 'mudou',
};

export default function DiffDeVersoes() {
  const titleId = useId();
  const [modo, setModo] = useState<'bytes' | 'funcoes'>('bytes');
  const [aberta, setAberta] = useState<string | undefined>();
  const bytes = useMemo(() => diffBytes(), []);
  const funcs = useMemo(() => diffFuncoes(), []);
  const pct = Math.round((bytes.diferentes / bytes.total) * 100);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Comparar versões</p>
        <h3 className="lw__title" id={titleId}>
          O que mudou da 1.3 para a 1.4?
        </h3>
        <p className="lw__lead">
          A placa roda a 1.3; a área de atualização da flash guarda a 1.4. As notas da versão dizem
          só "correções". Compare o começo das duas imagens de dois jeitos.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__choices" role="radiogroup" aria-label="Tipo de comparação">
          <label className="lw__choice">
            <input
              type="radio"
              name="modo-diff"
              checked={modo === 'bytes'}
              onChange={() => setModo('bytes')}
            />
            Byte a byte
          </label>
          <label className="lw__choice">
            <input
              type="radio"
              name="modo-diff"
              checked={modo === 'funcoes'}
              onChange={() => setModo('funcoes')}
            />
            Função a função
          </label>
        </div>

        {modo === 'bytes' ? (
          <div className="emb__tiles">
            <p className="emb__tile emb__tile--danger">
              <span>Bytes diferentes na mesma posição</span>
              <strong data-bytes-diferentes>
                {bytes.diferentes.toLocaleString('pt-BR')} de {bytes.total.toLocaleString('pt-BR')}{' '}
                ({pct} %)
              </strong>
            </p>
            <p className="emb__tile">
              <span>Conclusão de quem só olha os bytes</span>
              <strong>"mudou quase tudo"</strong>
            </p>
          </div>
        ) : (
          <div className="emb__scroll" tabIndex={0}>
            <table className="emb__table" data-diff-funcoes>
              <thead>
                <tr>
                  <th>Função (nomeada na 1.3)</th>
                  <th>Estado</th>
                  <th>1.3</th>
                  <th>1.4</th>
                  <th>Tamanho</th>
                </tr>
              </thead>
              <tbody>
                {funcs.map((f) => (
                  <tr key={f.nome}>
                    <td className="emb__mono">
                      {f.estado === 'mudou' ? (
                        <button type="button" className="lw__btn" onClick={() => setAberta(f.nome)}>
                          {f.nome}
                        </button>
                      ) : (
                        f.nome
                      )}
                    </td>
                    <td className={`re__state--${f.estado}`} data-estado={f.estado}>
                      {ESTADOS[f.estado]}
                    </td>
                    <td className="emb__num">{hex(f.endereco13)}</td>
                    <td className="emb__num">{hex(f.endereco14)}</td>
                    <td className="emb__num">
                      {f.tamanho13}
                      {f.tamanho14 !== f.tamanho13 ? ` → ${f.tamanho14}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {modo === 'funcoes' && !aberta && (
          <p className="lw__note">
            Toque no nome da função que mudou para ver o código das duas versões.
          </p>
        )}
        {modo === 'funcoes' && aberta && (
          <div className="re__diff" data-aberta={aberta}>
            <CodeListing code={RECEBER_13} label="Versão 1.3, descompilada" />
            <CodeListing code={RECEBER_14} label="Versão 1.4, descompilada" on={LINHAS_NOVAS} />
          </div>
        )}
      </div>
    </section>
  );
}
