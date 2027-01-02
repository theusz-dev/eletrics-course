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
import type { PartProps } from '../../three/types';
import Palco from '../embarcados/Palco';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m45.css';

const fmt = (n: number, d = 0) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });

const LOTES = [1000, 10000, 50000];

/** What the product looks like in each stage. */
const CENA: Record<string, { part: string; props: Record<string, unknown>; texto: string }> = {
  conceito: {
    part: 'logger-bench',
    props: {},
    texto: 'Placa de desenvolvimento, módulos prontos e fios: serve para provar a ideia.',
  },
  evt: {
    part: 'sensor-board',
    props: {},
    texto: 'A primeira placa própria, com tudo num circuito só.',
  },
  'pre-emc': {
    part: 'sensor-board',
    props: { block: 'alimentacao' },
    texto: 'A placa vai para a câmara. O cabo USB costuma ser a antena do ruído.',
  },
  dvt: {
    part: 'iot-node',
    props: { open: true, state: 'medindo' },
    texto: 'A placa dentro do gabinete final, pronta para calor, queda e vida útil.',
  },
  laboratorio: {
    part: 'iot-node',
    props: { open: true, state: 'transmitindo' },
    texto: 'O laboratório mede o que o aparelho emite e o que ele aguenta.',
  },
  anatel: {
    part: 'iot-node',
    props: { open: true, state: 'transmitindo' },
    texto: 'O rádio é o que a Anatel quer ver: potência, faixa e emissões fora dela.',
  },
  piloto: {
    part: 'iot-node',
    props: { open: false, state: 'medindo' },
    texto: 'As primeiras unidades montadas na linha, já fechadas.',
  },
  producao: {
    part: 'iot-node',
    props: { open: false, state: 'transmitindo' },
    texto: 'O produto que o cliente tira da caixa.',
  },
};

export default function LinhaDoProduto({ poster }: { poster?: string }) {
  const titleId = useId();
  const [e, setE] = useState<Escolhas>({
    preTesteEmc: false,
    radio: 'modulo',
    gravacao: 'manual',
    lote: 10000,
  });
  const lista = etapas(e);
  const p = prazo(e);
  const [sel, setSel] = useState('conceito');
  const atual = lista.find((x) => x.id === sel) ?? lista[0]!;
  const cena = CENA[atual.id]!;
  const inicio = lista.map((_, i) => lista.slice(0, i).reduce((s, x) => s + x.semanas, 0));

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
        <Palco
          part={cena.part}
          props={cena.props as PartProps}
          label={`O produto na etapa ${atual.nome}`}
          description={cena.texto}
          poster={atual.id === 'conceito' ? poster : undefined}
          caption={`${atual.nome}. ${cena.texto}`}
        />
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
        <ol className="m45__gantt" aria-label="Etapas até a loja">
          {lista.map((x, i) => (
            <li key={x.id}>
              <button
                type="button"
                aria-pressed={x.id === atual.id}
                className="m45__gantt-linha"
                onClick={() => setSel(x.id)}
              >
                <span className="m45__gantt-nome">{x.nome}</span>
                <span className="m45__gantt-trilho">
                  <span
                    className={`m45__gantt-barra m45__gantt-barra--${x.id}`}
                    style={{
                      left: `${(100 * inicio[i]!) / p.semanas}%`,
                      width: `${(100 * x.semanas) / p.semanas}%`,
                    }}
                  />
                </span>
                <span className="m45__gantt-sem">{x.semanas} sem.</span>
              </button>
            </li>
          ))}
        </ol>
        <p className="lw__note">
          <strong>{atual.nome}:</strong> {atual.oQue}
        </p>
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
