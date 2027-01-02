/*
 * Lesson 47.8: build, load, read and unload a tiny kernel module that
 * creates /dev/ola. Four colleagues' versions carry the classic mistakes.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import SerialTerminal, { type TermLine } from '../embarcados/SerialTerminal';
import { codigo, comando, INICIAL, VERSOES, type Estado, type Versao } from './driver';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m47.css';

export default function PrimeiroDriver() {
  const titleId = useId();
  const [v, setV] = useState<Versao>('certo');
  const [s, setS] = useState<Estado>(INICIAL);

  function onLine(line: string): TermLine[] {
    const r = comando(line, v, s);
    setS(r.estado);
    return r.linhas;
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Driver do kernel</p>
        <h3 className="lw__title" id={titleId}>
          Carregue o módulo e leia a mensagem do kernel
        </h3>
        <p className="lw__lead">
          Na placa, compile com make, carregue com sudo insmod ola.ko, leia com cat /dev/ola e
          confira o dmesg. Depois troque para as versões dos colegas e descubra o que cada uma faz.
        </p>
      </div>
      <div className="lw__body">
        <label className="lw__field">
          <span className="lw__legend">Versão do ola.c</span>
          <select
            value={v}
            onChange={(e) => {
              setV(e.target.value as Versao);
              setS(INICIAL);
            }}
          >
            {VERSOES.map((x) => (
              <option key={x.id} value={x.id}>
                {x.nome}
              </option>
            ))}
          </select>
        </label>
        <details>
          <summary>Ver o código desta versão</summary>
          <CodeListing code={codigo(v)} label={`ola.c, ${VERSOES.find((x) => x.id === v)!.nome}`} />
        </details>
        <div className="emb__tiles">
          <p className={`emb__tile ${s.compilado ? 'emb__tile--ok' : ''}`}>
            <span>ola.ko</span>
            <strong>{s.compilado ? 'compilado' : 'não existe'}</strong>
          </p>
          <p
            className={`emb__tile ${s.carregado ? 'emb__tile--ok' : s.travado ? 'emb__tile--danger' : ''}`}
          >
            <span>No kernel</span>
            <strong data-modulo={s.travado ? 'oops' : s.carregado ? 'carregado' : 'fora'}>
              {s.travado ? 'oops' : s.carregado ? 'carregado' : 'fora'}
            </strong>
          </p>
          <p className="emb__tile">
            <span>Leituras</span>
            <strong>{s.leituras}</strong>
          </p>
        </div>
        <SerialTerminal
          label="Terminal da placa, pasta do módulo"
          resetKey={v}
          onLine={onLine}
          intro={[{ kind: 'sys', text: 'dev@placa:~/ola$ (digite ajuda)' }]}
          placeholder="Ex.: make"
        />
      </div>
    </section>
  );
}
