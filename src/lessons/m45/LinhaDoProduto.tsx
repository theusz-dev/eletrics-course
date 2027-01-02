/*
 * Lesson 45.5: the timeline from prototype to store, with three decisions
 * that move it.
 */
import { useId, useState } from 'react';
import {
  etapas,
  horasDeGravacao,
  prazo,
  type Escolhas,
  type Gravacao,
  type Radio,
} from './produto';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m45.css';

const fmt = (n: number, d = 0) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

const LOTES = [1000, 10000, 50000];

export default function LinhaDoProduto() {
  const titleId = useId();
  const [e, setE] = useState<Escolhas>({
    preTesteEmc: false,
    radio: 'modulo',
    gravacao: 'manual',
    lote: 10000,
  });
  const lista = etapas(e);
  const p = prazo(e);
  const total = p.seReprovar;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Do protótipo ao produto</p>
        <h3 className="lw__title" id={titleId}>
          Um sensor Wi-Fi a caminho da loja
        </h3>
        <p className="lw__lead">
          O protótipo funciona na bancada. Tome três decisões e veja quanto tempo falta até a
          primeira unidade ser vendida. Os prazos são típicos de uma empresa pequena com fábrica
          terceirizada.
        </p>
      </div>
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__check">
            <input
              type="checkbox"
              checked={e.preTesteEmc}
              onChange={(x) => setE({ ...e, preTesteEmc: x.target.checked })}
            />
            Fazer pré-teste de EMC antes dos ensaios oficiais
          </label>
          <label className="lw__field">
            <span className="lw__legend">Rádio</span>
            <select
              value={e.radio}
              onChange={(x) => setE({ ...e, radio: x.target.value as Radio })}
            >
              <option value="modulo">Módulo Wi-Fi já homologado</option>
              <option value="proprio">Chip de rádio desenhado na placa</option>
              <option value="nenhum">Sem rádio (versão com cabo)</option>
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Gravação na fábrica</span>
            <select
              value={e.gravacao}
              onChange={(x) => setE({ ...e, gravacao: x.target.value as Gravacao })}
            >
              <option value="manual">Manual, com a IDE (3 min por unidade)</option>
              <option value="jiga">Jiga de gravação e teste (20 s por unidade)</option>
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Primeiro lote</span>
            <select value={e.lote} onChange={(x) => setE({ ...e, lote: Number(x.target.value) })}>
              {LOTES.map((l) => (
                <option key={l} value={l}>
                  {fmt(l)} unidades
                </option>
              ))}
            </select>
          </label>
        </div>
        <ol className="m45__timeline" aria-label="Etapas até a loja">
          {lista.map((x) => (
            <li key={x.id}>
              <span
                className="m45__timeline-bar"
                style={{ width: `${(x.semanas / total) * 100}%` }}
              />
              <span className="m45__timeline-text">
                <strong>
                  {x.nome} · {x.semanas} sem.
                </strong>{' '}
                {x.oQue}
              </span>
            </li>
          ))}
        </ol>
        <div className="emb__tiles">
          <div className="emb__tile emb__tile--ok">
            <span>Se passar de primeira</span>
            <strong data-prazo={p.semanas}>{p.semanas} semanas</strong>
          </div>
          <div className="emb__tile emb__tile--danger">
            <span>Se reprovar no laboratório</span>
            <strong data-reprovar={p.seReprovar}>{p.seReprovar} semanas</strong>
          </div>
          <div className="emb__tile">
            <span>Horas de gravação do lote</span>
            <strong data-horas>{fmt(horasDeGravacao(e), 0)} h</strong>
          </div>
        </div>
        <p className="lw__note">
          {e.preTesteEmc
            ? 'Com o pré-teste, uma reprovação costuma pedir só um ajuste (um filtro, uma ferrite, um capacitor).'
            : 'Sem pré-teste, a emissão em excesso aparece tarde e costuma pedir uma nova revisão da placa.'}
        </p>
      </div>
    </section>
  );
}
