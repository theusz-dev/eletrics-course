/*
 * Lesson 44.3: binary frames from a cold-room sensor. Pick the struct format
 * and whether the CRC is checked; read one frame byte by byte and see the
 * chart of all readings the script would save.
 */
import { useId, useMemo, useState } from 'react';
import LogView, { type LogLine } from './LogView';
import { decodificar, FORMATOS, hex2, QUADROS } from './quadros';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m44.css';

const W = 340;
const H = 170;
const PAD = { l: 44, r: 10, t: 12, b: 26 };

export default function DecodificadorDeQuadros() {
  const titleId = useId();
  const [fmt, setFmt] = useState(FORMATOS[0]!.fmt);
  const [crc, setCrc] = useState(false);
  const [k, setK] = useState(0);

  const todos = useMemo(() => QUADROS.map((q) => decodificar(q, fmt, crc)), [fmt, crc]);
  const d = todos[k]!;
  const n = d.bytes[1]!;

  const linhas: LogLine[] = [
    { kind: 'in', text: `>>> quadro = bytes.fromhex("${d.bytes.map(hex2).join(' ')}")` },
  ];
  if (crc) {
    linhas.push({ kind: 'in', text: '>>> crc_ok(quadro)' });
    linhas.push({
      kind: d.crcOk ? 'out' : 'err',
      text: d.crcOk
        ? `True   (recebido 0x${d.crcRecebido.toString(16).toUpperCase().padStart(4, '0')}, calculado igual)`
        : `False  (recebido 0x${d.crcRecebido.toString(16).toUpperCase().padStart(4, '0')}, calculado 0x${d.crcCalculado.toString(16).toUpperCase().padStart(4, '0')}): quadro descartado`,
    });
  }
  if (!crc || d.crcOk) {
    linhas.push({ kind: 'in', text: `>>> struct.unpack("${fmt}", quadro[2:${2 + n}])` });
    if (d.erro) linhas.push({ kind: 'err', text: d.erro });
    else if (d.valores) {
      linhas.push({ kind: 'out', text: `(${d.valores.join(', ')})` });
      const [seq, t, u, ms] = d.valores as [number, number, number, number];
      linhas.push({
        kind: 'sys',
        text: `# seq ${seq}: ${(t / 100).toFixed(2).replace('.', ',')} °C, ${(u / 10).toFixed(1).replace('.', ',')} %, ${ms / 1000} s desde o boot`,
      });
    }
  }

  // Chart: every frame the script keeps, temperature in °C.
  const pontos = todos.flatMap((x, i) =>
    x.valores ? [{ i, t: x.valores[1]! / 100, bad: !x.crcOk }] : [],
  );
  const ts = pontos.map((p) => p.t);
  const ymin = Math.floor(Math.min(-20, ...ts) / 5) * 5;
  const ymax = Math.ceil(Math.max(-10, ...ts) / 5) * 5;
  const x = (i: number) => PAD.l + (i / (QUADROS.length - 1)) * (W - PAD.l - PAD.r);
  const y = (t: number) => PAD.t + ((ymax - t) / (ymax - ymin || 1)) * (H - PAD.t - PAD.b);
  const ticks = [ymin, (ymin + ymax) / 2, ymax];
  const absurdo = ts.some((t) => t < -40 || t > 60);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">struct e CRC</p>
        <h3 className="lw__title" id={titleId}>
          Quadros do sensor da câmara fria
        </h3>
        <p className="lw__lead">
          Um sensor manda um quadro binário por minuto: início 0xAA, tamanho, 9 bytes de dados e o
          CRC-16. Escolha como o script decodifica e veja o gráfico que ele salvaria.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Formato do struct.unpack</legend>
          <div className="lw__choices">
            {FORMATOS.map((f) => (
              <label key={f.fmt} className="lw__choice">
                <input
                  type="radio"
                  name={`fmt-${titleId}`}
                  checked={fmt === f.fmt}
                  onChange={() => setFmt(f.fmt)}
                />
                <code>{f.fmt}</code>&nbsp;<small>({f.nota})</small>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="lw__check">
          <input type="checkbox" checked={crc} onChange={(e) => setCrc(e.target.checked)} />
          Conferir o CRC antes de decodificar
        </label>
        <div className="emb__tabs" role="group" aria-label="Quadro">
          {QUADROS.map((_, i) => (
            <button
              key={i}
              type="button"
              className="lw__btn"
              aria-pressed={i === k}
              onClick={() => setK(i)}
            >
              Quadro {i + 1}
            </button>
          ))}
        </div>
        <div className="m44__bytes" aria-label={`Bytes do quadro ${k + 1}`} role="group">
          {d.bytes.map((b, i) => (
            <span
              key={i}
              className={
                i < 2
                  ? 'm44__b-head'
                  : i >= 2 + n
                    ? crc && !d.crcOk
                      ? 'm44__b-bad'
                      : 'm44__b-crc'
                    : undefined
              }
            >
              {hex2(b)}
            </span>
          ))}
        </div>
        <p className="emb__legend">
          <span>Borda amarela: início e tamanho</span>
          <span>Sem borda: os 9 bytes de dados</span>
          <span>Borda roxa: CRC (byte baixo primeiro)</span>
        </p>
        <LogView label={`Python decodificando o quadro ${k + 1}`} lines={linhas} />
        <svg
          className="m44__chart"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Gráfico da temperatura: ${pontos.length} pontos salvos, de ${ts.length ? Math.min(...ts).toFixed(1) : '—'} a ${ts.length ? Math.max(...ts).toFixed(1) : '—'} °C`}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line className="m44__grid" x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} />
              <text x={PAD.l - 6} y={y(t) + 4} textAnchor="end">
                {String(Math.round(t)).replace('-', '−')} °C
              </text>
            </g>
          ))}
          <polyline
            className="m44__line"
            points={pontos.map((p) => `${x(p.i)},${y(p.t)}`).join(' ')}
          />
          {pontos.map((p) => (
            <circle
              key={p.i}
              className={p.bad ? 'm44__dot m44__dot--bad' : 'm44__dot'}
              cx={x(p.i)}
              cy={y(p.t)}
              r={p.i === k ? 5 : 3.5}
            />
          ))}
          <text x={(W + PAD.l) / 2} y={H - 6} textAnchor="middle">
            quadros 1 a {QUADROS.length}, um por minuto
          </text>
        </svg>
        <p
          className={`lw__status ${absurdo || pontos.some((p) => p.bad) ? 'lw__status--danger' : pontos.length === 0 ? 'lw__status--warn' : 'lw__status--ok'}`}
          aria-live="polite"
          data-grafico={
            absurdo
              ? 'absurdo'
              : pontos.some((p) => p.bad)
                ? 'com-lixo'
                : pontos.length
                  ? 'ok'
                  : 'vazio'
          }
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {pontos.length === 0
            ? 'Nenhum quadro decodificado: o formato não bate com o tamanho dos dados.'
            : absurdo
              ? 'O gráfico mostra temperaturas impossíveis numa câmara fria: o formato está errado.'
              : pontos.some((p) => p.bad)
                ? `${pontos.length} pontos salvos, um deles corrompido (ponto vermelho). Ligue a conferência do CRC.`
                : `${pontos.length} pontos salvos, todos conferidos.`}
        </p>
      </div>
    </section>
  );
}
