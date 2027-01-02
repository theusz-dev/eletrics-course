/*
 * Lesson 50.5: a CANopen node from power-up to Operational. The student plays
 * the master: NMT commands, SDO reads and writes, and time passing to see the
 * heartbeat and the PDOs on the bus.
 */
import { useId, useState } from 'react';
import { hex2 } from './escravo';
import {
  NMT,
  NOME_ESTADO,
  comandoNmt,
  escreverSdo,
  ligar,
  lerSdo,
  noNovo,
  passarTempo,
  type No,
  type QuadroCan,
} from './canopen';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m50.css';

type Acao = { label: string; run: (n: No) => { no: No; quadros: QuadroCan[] } };

const NMTS: Acao[] = [
  { label: 'NMT: iniciar (01)', run: (n) => comandoNmt(n, NMT.iniciar) },
  { label: 'NMT: parar (02)', run: (n) => comandoNmt(n, NMT.parar) },
  { label: 'NMT: pré-operacional (80)', run: (n) => comandoNmt(n, NMT.preOperacional) },
  { label: 'NMT: reiniciar o nó (81)', run: (n) => comandoNmt(n, NMT.resetarNo) },
];

const SDOS: Acao[] = [
  { label: 'Ler 1000h: tipo do aparelho', run: (n) => lerSdo(n, 0x1000, 0) },
  { label: 'Ler 6000h:1: temperatura', run: (n) => lerSdo(n, 0x6000, 1) },
  { label: 'Escrever 1017h = 1.000 ms (heartbeat)', run: (n) => escreverSdo(n, 0x1017, 0, 1000) },
  { label: 'Escrever 1800h:5 = 500 ms (TPDO1)', run: (n) => escreverSdo(n, 0x1800, 5, 500) },
  { label: 'Escrever 1000h (só de leitura)', run: (n) => escreverSdo(n, 0x1000, 0, 1, 4) },
  { label: 'Ler 2000h (não existe)', run: (n) => lerSdo(n, 0x2000, 0) },
];

const idHex = (id: number) => id.toString(16).toUpperCase().padStart(3, '0') + 'h';

export default function NoCanopen() {
  const titleId = useId();
  const [no, setNo] = useState<No>(noNovo);
  const [log, setLog] = useState<QuadroCan[]>([]);

  function fazer(r: { no: No; quadros: QuadroCan[] }) {
    setNo(r.no);
    setLog((l) => [...l, ...r.quadros].slice(-40));
  }

  const ligado = no.estado !== 'inicializando';

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">CANopen</p>
        <h3 className="lw__title" id={titleId}>
          Um nó entrando em operação
        </h3>
        <p className="lw__lead">
          O módulo de temperatura é o nó 5. Você é o mestre: ligue o nó, configure pelo SDO, coloque
          em operação e veja o que aparece no barramento.
        </p>
      </div>
      <div className="lw__body">
        <p>
          Estado do nó 5:{' '}
          <span className="m50__estado" data-estado={no.estado} aria-live="polite">
            {ligado ? NOME_ESTADO[no.estado] : 'Desligado'}
          </span>
        </p>
        <div className="emb__tabs" role="group" aria-label="Energia e tempo">
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            onClick={() => fazer(ligar(no))}
          >
            Ligar o nó
          </button>
          <button
            type="button"
            className="lw__btn"
            disabled={!ligado}
            onClick={() => fazer({ no, quadros: passarTempo(no, 1000) })}
          >
            Passar 1 segundo
          </button>
          <button
            type="button"
            className="lw__btn"
            onClick={() => {
              setNo(noNovo());
              setLog([]);
            }}
          >
            Desligar e limpar
          </button>
        </div>
        <div className="emb__tabs" role="group" aria-label="Comandos NMT">
          {NMTS.map((a) => (
            <button
              key={a.label}
              type="button"
              className="lw__btn"
              disabled={!ligado}
              onClick={() => fazer(a.run(no))}
            >
              {a.label}
            </button>
          ))}
        </div>
        <div className="emb__tabs" role="group" aria-label="Pedidos SDO">
          {SDOS.map((a) => (
            <button
              key={a.label}
              type="button"
              className="lw__btn"
              disabled={!ligado}
              onClick={() => fazer(a.run(no))}
            >
              {a.label}
            </button>
          ))}
        </div>
        <div className="emb__scroll" tabIndex={0} aria-label="Quadros no barramento CAN">
          <table className="emb__table" data-log>
            <thead>
              <tr>
                <th>ID</th>
                <th>Dados</th>
                <th>De</th>
                <th>O que é</th>
              </tr>
            </thead>
            <tbody>
              {log.length === 0 ? (
                <tr>
                  <td colSpan={4}>Barramento em silêncio.</td>
                </tr>
              ) : (
                log.map((q, i) => (
                  <tr key={i}>
                    <td className="emb__mono">{idHex(q.id)}</td>
                    <td className="emb__mono">{q.dados.map(hex2).join(' ')}</td>
                    <td>{q.de === 'mestre' ? 'mestre' : 'nó 5'}</td>
                    <td>{q.texto}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <p className="lw__note">
          IDs do nó 5: 705h boot-up e heartbeat · 185h TPDO1 · 605h pedido SDO · 585h resposta SDO ·
          000h comandos NMT (para todos).
        </p>
      </div>
    </section>
  );
}
