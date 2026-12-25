/*
 * Lesson 29.8: the PLC asks, the inverter answers. The student builds a
 * Modbus RTU request, sees the bytes with the CRC and the reply.
 */
import { useId, useState } from 'react';
import { formatNumber } from '../m00/formato';
import {
  frameTimeMs,
  hex,
  initialRegisters,
  INVERTER_ADDRESS,
  REGISTERS,
  requestFrame,
  serve,
  type FunctionCode,
  type Reply,
} from './modbus';
import { Check, Choices, Head, Readout } from './ui';
import '../m00/widget.css';
import './m29.css';

interface Exchange {
  request: number[];
  reply: Reply;
  noisy: boolean;
}

function Bytes({ bytes, label }: { bytes: number[]; label: string }) {
  return (
    <p className="m29__bytes" aria-label={`${label}: ${hex(bytes)}`}>
      {bytes.map((b, i) => (
        <span key={i} data-crc={i >= bytes.length - 2 ? 'true' : undefined}>
          {b.toString(16).toUpperCase().padStart(2, '0')}
        </span>
      ))}
    </p>
  );
}

export default function QuadroModbus() {
  const titleId = useId();
  const [address, setAddress] = useState(1);
  const [fn, setFn] = useState<FunctionCode>(3);
  const [register, setRegister] = useState(0);
  const [value, setValue] = useState(1);
  const [noise, setNoise] = useState(false);
  const [regs, setRegs] = useState(initialRegisters);
  const [last, setLast] = useState<Exchange | undefined>();

  const request = requestFrame({ address, fn, register, value });
  const send = () => {
    const onLine = [...request];
    // Noise flips one bit of the register field on the way.
    if (noise) onLine[3] = onLine[3]! ^ 0x04;
    const reply = serve(onLine, regs);
    if (reply.kind === 'ok') setRegs(reply.registers);
    setLast({ request: onLine, reply, noisy: noise });
  };

  const decoded = (() => {
    if (!last) return undefined;
    const r = last.reply;
    if (r.kind === 'nenhuma')
      return r.reason === 'crc'
        ? 'Nenhuma resposta. O inversor calculou o CRC do que chegou, não bateu com os dois últimos bytes, e descartou a mensagem em silêncio. O CLP espera o tempo de resposta e acusa falha de comunicação.'
        : `Nenhuma resposta: ninguém na rede tem o endereço ${last.request[0]}. O inversor é o ${INVERTER_ADDRESS}. O CLP espera e acusa falha de comunicação.`;
    if (r.kind === 'excecao')
      return `Resposta de exceção (função ${last.request[1]} + 128, código ${r.code}): ${r.text}`;
    if (r.values) {
      const start = (last.request[2]! << 8) | last.request[3]!;
      return r.values
        .map((v, i) => {
          const def = REGISTERS[start + i]!;
          return `Registrador ${start + i} (${def.name}): ${formatNumber(v, 0)}${def.unit ? ` → ${formatNumber(v * def.scale, 1)} ${def.unit}` : ''}`;
        })
        .join(' · ');
    }
    return 'O inversor repetiu a mensagem: escrita aceita.';
  })();

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <Head
        id={titleId}
        kicker="Modbus RTU"
        title="O CLP pergunta, o inversor responde"
        lead={`Monte a mensagem, veja os bytes que vão pelo par de fios do RS-485 e a resposta. O inversor da esteira está no endereço ${INVERTER_ADDRESS}; os registradores são os do manual dele, na tabela abaixo.`}
      />
      <div className="lw__body">
        <div className="lw__controls lw__controls--cols">
          <label className="lw__field">
            <span>Endereço do escravo</span>
            <select value={address} onChange={(e) => setAddress(Number(e.target.value))}>
              {[1, 2, 3, 4, 5].map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
          <Choices
            legend="Função"
            value={fn}
            options={[
              { value: 3, label: '03: ler registradores' },
              { value: 6, label: '06: escrever um registrador' },
            ]}
            onChange={setFn}
          />
          <label className="lw__field">
            <span>Registrador inicial</span>
            <select value={register} onChange={(e) => setRegister(Number(e.target.value))}>
              {[0, 1, 2, 3, 4, 5].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <label className="lw__field">
            <span>{fn === 3 ? 'Quantidade de registradores' : 'Valor a escrever'}</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={fn === 3 ? 5 : 65535}
              value={value}
              onChange={(e) =>
                setValue(Math.max(0, Math.min(65535, Math.round(Number(e.target.value) || 0))))
              }
            />
          </label>
          <Check
            label="Ruído na linha (cabo sem blindagem perto do motor)"
            checked={noise}
            onChange={setNoise}
          />
        </div>
        <div>
          <span className="lw__value-label">Pergunta do CLP</span>
          <Bytes bytes={request} label="Pergunta" />
          <p className="lw__note">
            endereço · função · registrador (2 bytes) · {fn === 3 ? 'quantidade' : 'valor'} (2
            bytes) · <span className="m29__crc-leg">CRC</span> ·{' '}
            {formatNumber(frameTimeMs(request.length, 9600), 1)} ms a 9.600 bit/s
          </p>
        </div>
        <button type="button" className="lw__btn lw__btn--primary" onClick={send}>
          Enviar
        </button>
        <div role="status" className="m29__resposta">
          {last && (
            <>
              <span className="lw__value-label">Resposta</span>
              {last.reply.kind === 'nenhuma' ? (
                <p className="m29__bytes m29__bytes--vazio">(silêncio)</p>
              ) : (
                <Bytes bytes={last.reply.frame} label="Resposta" />
              )}
              <p
                className={`lw__status ${last.reply.kind === 'ok' ? 'lw__status--ok' : 'lw__status--warn'}`}
                data-resposta={last.reply.kind}
              >
                {decoded}
              </p>
            </>
          )}
        </div>
        <div className="m29__readouts">
          <Readout label="Visor do inversor" data="visor">
            {formatNumber(regs[2]! / 10, 1)} Hz
          </Readout>
          <Readout label="Corrente do motor">{formatNumber(regs[3]! / 10, 1)} A</Readout>
        </div>
        <table className="m29__tabela">
          <caption>Mapa de registradores do inversor (genérico, do curso)</caption>
          <thead>
            <tr>
              <th scope="col">Nº</th>
              <th scope="col">O que é</th>
              <th scope="col">Escala</th>
              <th scope="col">Acesso</th>
            </tr>
          </thead>
          <tbody>
            {REGISTERS.map((r) => (
              <tr key={r.register}>
                <td>{r.register}</td>
                <td>{r.name}</td>
                <td>{r.unit ? `${formatNumber(r.scale, 1)} ${r.unit}` : '—'}</td>
                <td>{r.writable ? 'ler e escrever' : 'só ler'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
