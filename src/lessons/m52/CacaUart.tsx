/*
 * Lesson 52.3: find the serial port on the four J3 pads with a multimeter and
 * a logic analyzer, measure the shortest pulse and decode the boot message at
 * the baud rate you pick.
 */
import { useId, useState } from 'react';
import Palco from '../embarcados/Palco';
import {
  BAUDS,
  PADS_J3,
  PAPEIS,
  baudDoPulso,
  captura,
  continuidade,
  continuidadeRegulador,
  decode,
  menorPulso,
  tensaoNoBoot,
  type Onda,
  type Papel,
} from './uart';
import '../m00/widget.css';
import '../embarcados/embarcados.css';
import './m52.css';

type Ferramenta = 'gnd' | 'reg' | 'volts' | 'analisador';

const FERRAMENTAS: { id: Ferramenta; texto: string }[] = [
  { id: 'gnd', texto: 'Continuidade com o terra (desligada)' },
  { id: 'reg', texto: 'Continuidade com a saída do regulador (desligada)' },
  { id: 'volts', texto: 'Tensão CC durante o boot' },
  { id: 'analisador', texto: 'Analisador lógico no boot' },
];

const br = (n: number, d = 2) =>
  n.toLocaleString('pt-BR', { maximumFractionDigits: d, minimumFractionDigits: d });
const JANELA_US = 360;

function tracePath(o: Onda | 'alto' | 'baixo', w: number, h: number): string {
  const y = (l: number) => (l ? 10 : h - 14);
  if (o === 'alto' || o === 'baixo') return `M0 ${y(o === 'alto' ? 1 : 0)} H${w}`;
  const t0 = o.bordas[0]![0] - 20;
  const sx = (t: number) => ((t - t0) / JANELA_US) * w;
  let d = `M0 ${y(1)}`;
  let lvl = 1;
  for (const [t, l] of o.bordas) {
    const x = sx(t);
    if (x > w) break;
    if (x < 0) {
      lvl = l;
      continue;
    }
    d += ` H${x.toFixed(1)} V${y(l)}`;
    lvl = l;
  }
  return `${d} H${w} V${y(lvl)}`;
}

export default function CacaUart({ poster }: { poster?: string }) {
  const titleId = useId();
  const [pad, setPad] = useState(1);
  const [tool, setTool] = useState<Ferramenta>('volts');
  const [papeis, setPapeis] = useState<Record<number, Papel | ''>>({});
  const [baud, setBaud] = useState(9_600);
  const real = PADS_J3.find((p) => p.n === pad)!.papel;
  const cap = captura(real);

  let leitura: string;
  if (tool === 'gnd')
    leitura = continuidade(real) === 'bipa' ? 'Bipa: 0,2 Ω' : 'Não bipa: circuito aberto';
  else if (tool === 'reg')
    leitura = continuidadeRegulador(real) === 'bipa' ? 'Bipa: 0,3 Ω' : 'Não bipa: circuito aberto';
  else if (tool === 'volts') {
    const v = tensaoNoBoot(real);
    leitura = `${br(v.volts)} V${v.oscila ? ', o último dígito dança enquanto o boot roda' : ', parado'}`;
  } else
    leitura =
      cap === 'alto'
        ? 'Linha parada em nível alto'
        : cap === 'baixo'
          ? 'Linha parada em 0'
          : 'Rajada de pulsos logo depois de ligar';

  const onda = typeof cap === 'object' ? cap : undefined;
  const pulso = onda ? menorPulso(onda) : undefined;
  const dec = onda ? decode(onda, baud) : undefined;
  const mapaCerto = PADS_J3.every((p) => papeis[p.n] === p.papel);

  return (
    <section className="lw not-prose" aria-labelledby={titleId}>
      <div className="lw__head">
        <p className="lw__kicker">Portas de depuração</p>
        <h3 className="lw__title" id={titleId}>
          Ache a serial nos pads J3
        </h3>
        <p className="lw__lead">
          Quatro furos sem nome. Escolha um pad e um instrumento, anote o que vê e descubra qual é o
          terra, o 3,3 V, o TX e o RX. Depois, meça o bit e leia a mensagem do boot.
        </p>
      </div>
      <div className="lw__body">
        <Palco
          part="undocumented-board"
          props={{
            probe: pad,
            power: tool === 'volts' || tool === 'analisador',
            labels: false,
          }}
          label="Pontas de prova nos furos do J3"
          description={`A placa em 3D com a ponta vermelha no furo ${pad} do J3 e a preta no terra, ${tool === 'volts' || tool === 'analisador' ? 'com a placa ligada' : 'com a placa desligada'}.`}
          poster={poster}
          caption={`Ponta vermelha no furo ${pad} do J3, preta no furo de fixação, que é terra. O furo 1 tem a ilha quadrada.`}
        />
        <div className="re__pads" role="group" aria-label="Pads do J3">
          {PADS_J3.map((p) => (
            <button
              key={p.n}
              type="button"
              className="re__pad"
              aria-pressed={pad === p.n}
              onClick={() => setPad(p.n)}
            >
              <small>J3</small>
              {p.n}
            </button>
          ))}
        </div>
        <label className="lw__field">
          <span className="lw__legend">Instrumento</span>
          <select value={tool} onChange={(e) => setTool(e.target.value as Ferramenta)}>
            {FERRAMENTAS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.texto}
              </option>
            ))}
          </select>
        </label>
        <p className="emb__tile" aria-live="polite">
          <span>Pad {pad}</span>
          <strong data-leitura>{leitura}</strong>
        </p>
        {tool === 'analisador' && (
          <svg
            className="re__trace"
            viewBox="0 0 600 72"
            preserveAspectRatio="none"
            aria-label={`Captura do pad ${pad}`}
          >
            <path d={tracePath(cap, 600, 72)} />
          </svg>
        )}
        {tool === 'analisador' && (
          <p className="lw__note">
            {onda
              ? `Primeiros ${JANELA_US} µs da rajada, logo depois de ligar.`
              : 'Sem atividade na captura.'}
          </p>
        )}

        <fieldset className="lw__group">
          <legend className="lw__legend">Sua conclusão</legend>
          <div className="emb__tiles">
            {PADS_J3.map((p) => (
              <label key={p.n} className="lw__field">
                <span>Pad {p.n}</span>
                <select
                  aria-label={`Função do pad ${p.n}`}
                  value={papeis[p.n] ?? ''}
                  onChange={(e) => setPapeis((x) => ({ ...x, [p.n]: e.target.value as Papel }))}
                >
                  <option value="">?</option>
                  {PAPEIS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.texto}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </fieldset>
        <p
          className={`lw__status ${mapaCerto ? 'lw__status--ok' : ''}`}
          data-mapa={mapaCerto ? 'certo' : 'incompleto'}
        >
          <span className="lw__status-dot" aria-hidden="true" />
          {mapaCerto
            ? 'Mapa certo. Ligue o RX do adaptador no TX da placa, o TX do adaptador no RX, e os terras juntos. Não ligue o 3,3 V.'
            : 'Preencha os quatro pads com o que as medidas mostraram.'}
        </p>

        {tool === 'analisador' && onda && pulso !== undefined && dec && (
          <div className="re__card">
            <h4>Baud rate</h4>
            <p>
              Menor pulso na captura:{' '}
              <strong className="emb__mono" data-pulso>
                {br(pulso)} µs
              </strong>
              . 1 / {br(pulso)} µs ={' '}
              {Math.round(baudDoPulso(pulso).calculado).toLocaleString('pt-BR')} bit/s.
            </p>
            <label className="lw__field">
              <span className="lw__legend">Velocidade do terminal</span>
              <select value={baud} onChange={(e) => setBaud(Number(e.target.value))}>
                {BAUDS.map((b) => (
                  <option key={b} value={b}>
                    {b.toLocaleString('pt-BR')} bit/s
                  </option>
                ))}
              </select>
            </label>
            <pre className="re__decoded" data-decodificado aria-live="polite">
              {dec.texto || '(nada)'}
            </pre>
            <p className="lw__note" data-erros>
              Erros de quadro: {dec.errosDeQuadro}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
