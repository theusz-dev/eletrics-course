/*
 * Lesson 50.7: an IO-Link master port configures a distance sensor, and the
 * sensor is later replaced. With Data Storage on, the new sensor gets the
 * same parameters; with it off, the machine changes behaviour silently.
 */
import { useId, useState } from 'react';
import Palco from '../embarcados/Palco';
import { hex2 } from './escravo';
import {
  DISTANCIA_MM,
  PONTO_DE_FABRICA,
  SENSOR_ORIGINAL,
  conectar,
  dadosDeProcesso,
  escreverPonto,
  lerIndice,
  portaNova,
  sensorNovoIgual,
  sensorOutroModelo,
  type Evento,
  type Porta,
  type Sensor,
} from './iolink';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m50.css';

const ESTADO = { vazia: 'Sem sensor', operando: 'Operate', erro: 'Erro de validação' } as const;

export default function MestreIoLink({ poster }: { poster?: string }) {
  const titleId = useId();
  const [porta, setPorta] = useState<Porta>(() => portaNova(true));
  const [log, setLog] = useState<Evento[]>([]);
  const pd = dadosDeProcesso(porta);

  function aplicar(r: { porta: Porta; eventos: Evento[] }) {
    setPorta(r.porta);
    setLog((l) => [...l, ...r.eventos].slice(-30));
  }

  function trocar(s: Sensor) {
    const vazia: Porta = { ...porta, estado: 'vazia', sensor: null };
    setLog((l) => [...l, { tipo: 'mestre' as const, texto: 'Sensor desconectado.' }]);
    const r = conectar(vazia, s);
    setPorta(r.porta);
    setLog((l) => [...l, ...r.eventos].slice(-30));
  }

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">IO-Link</p>
        <h3 className="lw__title" id={titleId}>
          O mestre configura o sensor
        </h3>
        <p className="lw__lead">
          Um sensor de distância na porta 1 do mestre IO-Link. A peça está a {DISTANCIA_MM} mm dele;
          a saída liga quando a peça está mais perto que o ponto de comutação.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="io-link-bench"
          props={{
            port: porta.estado,
            point: porta.sensor?.pontoMm ?? PONTO_DE_FABRICA,
            distance: DISTANCIA_MM,
            other: porta.sensor !== null && porta.sensor.modelo !== SENSOR_ORIGINAL.modelo,
          }}
          label="Sensor na porta 1"
          description={`Mestre IO-Link, sensor a laser e uma caixa a ${DISTANCIA_MM} mm numa esteira com régua. O ponteiro verde marca o ponto de comutação.`}
          poster={poster}
          caption={
            porta.estado === 'vazia'
              ? 'Porta vazia: o cabo está solto na mesa.'
              : porta.estado === 'erro'
                ? 'LED vermelho: o mestre não aceitou este modelo.'
                : pd?.saida
                  ? 'A caixa está antes do ponteiro verde: a saída está ligada.'
                  : 'A caixa está depois do ponteiro verde: a saída está desligada.'
          }
        />
        <label className="lw__check">
          <input
            type="checkbox"
            checked={porta.backupLigado}
            onChange={(e) => {
              setPorta(portaNova(e.target.checked));
              setLog([]);
            }}
          />
          Data Storage ligado na porta (o mestre guarda uma cópia dos parâmetros)
        </label>
        <div className="emb__tabs" role="group" aria-label="Sensor">
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            disabled={porta.estado !== 'vazia'}
            onClick={() => aplicar(conectar(porta, SENSOR_ORIGINAL))}
          >
            Conectar o sensor
          </button>
          <button
            type="button"
            className="lw__btn"
            disabled={porta.estado === 'vazia'}
            onClick={() => trocar(sensorNovoIgual())}
          >
            Trocar por um novo igual, de fábrica
          </button>
          <button
            type="button"
            className="lw__btn"
            disabled={porta.estado === 'vazia'}
            onClick={() => trocar(sensorOutroModelo())}
          >
            Trocar por outro modelo
          </button>
        </div>
        <div className="emb__tabs" role="group" aria-label="Parâmetros (ISDU)">
          <button
            type="button"
            className="lw__btn"
            onClick={() => aplicar(escreverPonto(porta, 150))}
          >
            Escrever ponto de comutação = 150 mm
          </button>
          <button
            type="button"
            className="lw__btn"
            onClick={() => aplicar(escreverPonto(porta, 500))}
          >
            Escrever 500 mm
          </button>
          <button
            type="button"
            className="lw__btn"
            onClick={() => setLog((l) => [...l, ...lerIndice(porta, 0x12)])}
          >
            Ler o nome do produto (0012h)
          </button>
          <button
            type="button"
            className="lw__btn"
            onClick={() => setLog((l) => [...l, ...lerIndice(porta, 0x15)])}
          >
            Ler o número de série (0015h)
          </button>
        </div>
        <div className="emb__tiles">
          <p
            className={`emb__tile ${porta.estado === 'erro' ? 'emb__tile--danger' : porta.estado === 'operando' ? 'emb__tile--ok' : ''}`}
          >
            <span>Porta 1</span>
            <strong data-porta={porta.estado}>{ESTADO[porta.estado]}</strong>
          </p>
          <p className="emb__tile">
            <span>Ponto de comutação no sensor</span>
            <strong data-ponto>{porta.sensor ? `${porta.sensor.pontoMm} mm` : '—'}</strong>
          </p>
          <p className="emb__tile">
            <span>Cópia no mestre</span>
            <strong>{porta.backup ? `${porta.backup.pontoMm} mm` : '—'}</strong>
          </p>
          <p className={`emb__tile ${pd?.saida ? 'emb__tile--ok' : ''}`}>
            <span>Saída para o CLP</span>
            <strong data-saida={pd ? (pd.saida ? 'ligada' : 'desligada') : 'sem-dados'}>
              {pd ? (pd.saida ? 'ligada' : 'desligada') : 'sem dados'}
            </strong>
          </p>
          <p className="emb__tile">
            <span>Dados de processo</span>
            <strong>{pd ? pd.bytes.map(hex2).join(' ') : '—'}</strong>
          </p>
        </div>
        <ol className="m50__etapas" aria-label="O que aconteceu na porta" aria-live="polite">
          {log.length === 0 ? (
            <li>Porta vazia. Conecte o sensor.</li>
          ) : (
            log.map((e, i) => (
              <li key={i} className={e.tipo === 'erro' ? 'm50__etapa--falha' : undefined}>
                <strong>
                  {e.tipo === 'sensor' ? 'Sensor' : e.tipo === 'erro' ? 'Erro' : 'Mestre'}:
                </strong>
                &nbsp;{e.texto}
              </li>
            ))
          )}
        </ol>
        <p className="lw__note">
          De fábrica o ponto é {PONTO_DE_FABRICA} mm. Dados de processo: 15 bits de distância e 1
          bit de saída, empacotados em 2 bytes.
        </p>
      </div>
    </section>
  );
}
