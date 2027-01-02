/*
 * Lesson 50.3: a simulated master talks to the student's transmitter, which
 * runs a Modbus RTU server. Pick the request and a fault on the line or in
 * the firmware, and follow each decision of the server.
 */
import { useId, useState } from 'react';
import CodeListing from '../embarcados/CodeListing';
import Palco from '../embarcados/Palco';
import { formatNumber } from '../m00/formato';
import {
  ESCRAVO_C,
  EXCECOES,
  HOLDING,
  LINHA_DO_MOTIVO,
  hex2,
  inputRegs,
  tempos,
  transmissorNovo,
  trocar,
  valoresDaResposta,
  type Defeitos,
  type Pedido,
  type Transmissor,
} from './escravo';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m50.css';

const PEDIDOS: { label: string; p: Pedido }[] = [
  {
    label: 'Ler a temperatura (04, reg. 0, 1 reg.)',
    p: { endereco: 1, funcao: 4, registrador: 0, quantidade: 1 },
  },
  {
    label: 'Ler todos os registradores de entrada (04, reg. 0, 5 reg.)',
    p: { endereco: 1, funcao: 4, registrador: 0, quantidade: 5 },
  },
  {
    label: 'Ler a configuração (03, reg. 0, 5 reg.)',
    p: { endereco: 1, funcao: 3, registrador: 0, quantidade: 5 },
  },
  {
    label: 'Gravar ajuste de +1,50 °C (06, reg. 2 = 150)',
    p: { endereco: 1, funcao: 6, registrador: 2, valor: 150 },
  },
  {
    label: 'Gravar ajuste de +9,00 °C (06, reg. 2 = 900)',
    p: { endereco: 1, funcao: 6, registrador: 2, valor: 900 },
  },
  {
    label: 'Escrever no registrador 7, que não existe (06)',
    p: { endereco: 1, funcao: 6, registrador: 7, valor: 1 },
  },
  {
    label: 'Filtro 2,0 s e alarme 90,00 °C juntos (16, reg. 3, 2 reg.)',
    p: { endereco: 1, funcao: 16, registrador: 3, valores: [20, 9000] },
  },
  {
    label: 'Ligar uma bobina (05), função que ele não tem',
    p: { endereco: 1, funcao: 5, registrador: 0, quantidade: 0xff00 },
  },
  {
    label: 'Ler o aparelho 7 (outro endereço)',
    p: { endereco: 7, funcao: 4, registrador: 0, quantidade: 1 },
  },
  {
    label: 'Broadcast: filtro de 5,0 s em todos (06, end. 0)',
    p: { endereco: 0, funcao: 6, registrador: 3, valor: 50 },
  },
];

type Falha = 'nenhuma' | 'bit' | 'pausa-curta' | 'pausa-longa' | 'flash';

const FALHAS: { id: Falha; label: string }[] = [
  { id: 'nenhuma', label: 'Sem falha' },
  { id: 'bit', label: 'Ruído troca um bit do byte 3' },
  { id: 'pausa-curta', label: 'O mestre para 1,5 ms no meio do pedido' },
  { id: 'pausa-longa', label: 'O mestre para 3 ms no meio do pedido' },
  { id: 'flash', label: 'O firmware grava na flash (120 ms) antes de responder' },
];

function defeitos(f: Falha): Defeitos {
  if (f === 'bit') return { bitTrocado: 2 };
  if (f === 'pausa-curta') return { pausa: { antes: 4, ms: 1.5 } };
  if (f === 'pausa-longa') return { pausa: { antes: 4, ms: 3 } };
  if (f === 'flash') return { atrasoMs: 120 };
  return {};
}

const RESULTADO = {
  ok: 'Resposta certa dentro do tempo limite.',
  excecao: 'Resposta de exceção: o pedido chegou inteiro, mas não pôde ser atendido.',
  'sem-resposta':
    'Tempo esgotado: o transmissor ficou quieto. O mestre vai repetir ou acusar falha.',
  tarde:
    'Tempo esgotado: a resposta veio, mas depois do limite. O mestre já desistiu, e ela ainda pode atropelar a próxima pergunta.',
  broadcast: 'Broadcast: o mestre não espera resposta de ninguém.',
};

function Bytes({
  bytes,
  original,
  pausaAntes,
  label,
}: {
  bytes: number[];
  original?: number[];
  pausaAntes?: number;
  label: string;
}) {
  return (
    <div className="m50__bytes" role="list" aria-label={label}>
      {bytes.map((b, i) => {
        const crc = i >= bytes.length - 2;
        const mudou = original && original[i] !== b;
        return (
          <span key={i} style={{ display: 'contents' }}>
            {pausaAntes === i && (
              <span className="m50__pausa" role="listitem">
                ‖ pausa
              </span>
            )}
            <span
              role="listitem"
              className={`m50__byte ${mudou ? 'm50__byte--mudou' : crc ? 'm50__byte--crc' : ''}`}
            >
              <strong>{hex2(b)}</strong>
              <small>{i === 0 ? 'end.' : i === 1 ? 'função' : crc ? 'CRC' : `byte ${i + 1}`}</small>
            </span>
          </span>
        );
      })}
    </div>
  );
}

const br = (v: number) => formatNumber(v, 2);
const s16 = (v: number) => (v >= 32768 ? v - 65536 : v);

export default function EscravoModbus({ poster }: { poster?: string }) {
  const titleId = useId();
  const [k, setK] = useState(0);
  const [falha, setFalha] = useState<Falha>('nenhuma');
  const [baud, setBaud] = useState(19200);
  const [estado, setEstado] = useState<Transmissor>(transmissorNovo);
  const [troca, setTroca] = useState<ReturnType<typeof trocar> | null>(null);
  const tm = tempos(baud);

  function enviar() {
    const d = defeitos(falha);
    const t = trocar(PEDIDOS[k]!.p, estado, baud, d);
    setTroca(t);
    setEstado(t.estado);
  }

  const ultimo = troca?.atendimentos[troca.atendimentos.length - 1];
  const linha = ultimo ? LINHA_DO_MOTIVO[ultimo.motivo] : undefined;
  const temp = s16(inputRegs(estado)[0]!) / 100;

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Modbus RTU escravo</p>
        <h3 className="lw__title" id={titleId}>
          O mestre pergunta, o seu firmware decide
        </h3>
        <p className="lw__lead">
          O transmissor de temperatura do curso tem o endereço 1. Escolha o pedido do mestre e uma
          falha, envie e acompanhe cada decisão do firmware.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="modbus-panel"
          props={{
            text: `${formatNumber(temp, 1)} °C`,
            active: !troca ? 0 : PEDIDOS[k]!.p.endereco === 1 ? 1 : 0,
          }}
          label="O mestre e o transmissor"
          description={`Painel com o CLP e os aparelhos da linha. O transmissor de temperatura mostra ${formatNumber(temp, 1)} °C.`}
          poster={poster}
          caption="O transmissor de endereço 1 é o primeiro da linha, ao lado do CLP. O LED BUS acende quando a pergunta é para ele."
        />
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span className="lw__legend">Pedido do mestre</span>
            <select value={k} onChange={(e) => setK(Number(e.target.value))}>
              {PEDIDOS.map((p, i) => (
                <option key={i} value={i}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Falha</span>
            <select value={falha} onChange={(e) => setFalha(e.target.value as Falha)}>
              {FALHAS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span className="lw__legend">Taxa da linha</span>
            <select value={baud} onChange={(e) => setBaud(Number(e.target.value))}>
              {[9600, 19200, 115200].map((b) => (
                <option key={b} value={b}>
                  {b.toLocaleString('pt-BR')} bit/s
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="emb__legend">
          <span>Um caractere: {formatNumber(tm.caractere, 3)} ms</span>
          <span>t1,5 = {formatNumber(tm.t15, 2)} ms</span>
          <span>t3,5 = {formatNumber(tm.t35, 2)} ms</span>
          <span>Tempo limite do mestre: 100 ms</span>
        </p>
        <div className="emb__tabs">
          <button type="button" className="lw__btn lw__btn--primary" onClick={enviar}>
            Enviar pedido
          </button>
          <button
            type="button"
            className="lw__btn"
            onClick={() => {
              setEstado(transmissorNovo());
              setTroca(null);
            }}
          >
            Religar o transmissor
          </button>
        </div>
        {troca && (
          <>
            <div>
              <p className="lw__legend">Na linha, do mestre para o transmissor</p>
              <Bytes
                bytes={troca.naLinha}
                original={troca.pedido}
                pausaAntes={falha === 'pausa-curta' || falha === 'pausa-longa' ? 4 : undefined}
                label="Bytes do pedido"
              />
            </div>
            {troca.atendimentos.map((a, i) => (
              <div key={i}>
                {troca.atendimentos.length > 1 && (
                  <p className="lw__legend">
                    O firmware viu o quadro {i + 1} de {troca.atendimentos.length}
                  </p>
                )}
                <ul className="m50__etapas" aria-label="Decisões do firmware">
                  {a.etapas.map((e, j) => (
                    <li key={j} className={e.ok ? undefined : 'm50__etapa--falha'}>
                      {e.texto}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {troca.resposta && (
              <div>
                <p className="lw__legend">Resposta do transmissor</p>
                <Bytes bytes={troca.resposta} label="Bytes da resposta" />
                <p className="lw__note">
                  {troca.resposta[1]! & 0x80
                    ? `Função ${hex2(troca.resposta[1]!)} = ${hex2(troca.resposta[1]! & 0x7f)} + 80: exceção ${troca.resposta[2]}, ${EXCECOES[troca.resposta[2]!]}.`
                    : valoresDaResposta(troca.resposta).length
                      ? `Valores: ${valoresDaResposta(troca.resposta).join(', ')}`
                      : 'Confirmação da escrita.'}
                  {troca.tempoResposta !== null &&
                    ` Tempo de resposta: ${formatNumber(troca.tempoResposta, 1)} ms.`}
                </p>
              </div>
            )}
            <p
              className={`lw__status ${troca.resultado === 'ok' || troca.resultado === 'broadcast' ? 'lw__status--ok' : troca.resultado === 'excecao' ? 'lw__status--warn' : 'lw__status--danger'}`}
              aria-live="polite"
              data-resultado={troca.resultado}
            >
              <span className="lw__status-dot" aria-hidden="true" />
              {RESULTADO[troca.resultado]}
            </p>
          </>
        )}
        <div className="emb__tiles">
          <p className="emb__tile">
            <span>Temperatura publicada</span>
            <strong data-temperatura>{br(temp)} °C</strong>
          </p>
          <p className="emb__tile">
            <span>{HOLDING[2].nome}</span>
            <strong>{br(s16((estado.holding[2]! + 65536) % 65536) / 100)} °C</strong>
          </p>
          <p className="emb__tile">
            <span>Filtro</span>
            <strong>{formatNumber(estado.holding[3]! / 10, 1)} s</strong>
          </p>
          <p className={`emb__tile ${estado.crcErrados ? 'emb__tile--warn' : ''}`}>
            <span>Quadros com CRC errado</span>
            <strong data-crc-errados>{estado.crcErrados}</strong>
          </p>
        </div>
        <CodeListing
          code={ESCRAVO_C}
          label="O fim do quadro no firmware, em C"
          on={linha ? [linha] : []}
        />
      </div>
    </section>
  );
}
