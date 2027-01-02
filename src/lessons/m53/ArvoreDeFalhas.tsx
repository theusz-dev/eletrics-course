/*
 * Lesson 53.7: the fault tree as a drawing, with the AND and OR gates of
 * lesson 11.2. With a shared relay, its failure jumps above the AND gate.
 * Decorative: the widget also writes the tree as text.
 */
import { umEm } from './fmea';

function Caixa({
  x,
  y,
  w = 128,
  t,
  p,
  tom = '',
}: {
  x: number;
  y: number;
  w?: number;
  t: string;
  p: string;
  tom?: string;
}) {
  return (
    <g transform={`translate(${x} ${y})`} className={`m53__no ${tom}`}>
      <rect x={-w / 2} y="0" width={w} height="42" rx="7" />
      <text y="18" textAnchor="middle" className="m53__no-t">
        {t}
      </text>
      <text y="34" textAnchor="middle">
        {p}
      </text>
    </g>
  );
}

/** Gate pointing up, 36 wide, output on top at (x, y). */
function Porta({ x, y, tipo }: { x: number; y: number; tipo: 'E' | 'OU' }) {
  return (
    <g transform={`translate(${x} ${y})`} className="m53__porta">
      <path
        d={
          tipo === 'E'
            ? 'M-19 38V19A19 19 0 0 1 19 19V38Z'
            : 'M-20 38Q-19 12 0 0Q19 12 20 38Q0 27 -20 38Z'
        }
      />
      <text y={tipo === 'E' ? 28 : 27} textAnchor="middle">
        {tipo}
      </text>
    </g>
  );
}

export default function ArvoreDeFalhas({
  limitador,
  mesmoRele,
  topo,
  controle,
  p,
}: {
  limitador: boolean;
  mesmoRele: boolean;
  topo: number;
  controle: number;
  p: { sensor: number; firmware: number; rele: number; limitador: number };
}) {
  const comum = limitador && mesmoRele;
  const fio = (d: string, ruim = false) => (
    <path d={d} className={`m53__fio ${ruim ? 'm53__fio--ruim' : ''}`} />
  );
  const cx = limitador ? 210 : 300;
  return (
    <div className="emb__scroll" tabIndex={0} role="group" aria-label="Desenho da árvore de falhas">
      <svg viewBox="0 0 600 348" className="m53__arvore" aria-hidden="true">
        {/* Wires first. */}
        {fio(`M300 46V${comum ? 62 : 74}`)}
        {comum && fio('M312 98V108H512V306H430V290', true)}
        {comum && fio('M288 98V112')}
        {limitador ? (
          <>
            {fio(`M${comum ? 288 : 291} ${comum ? 150 : 112}V${comum ? 158 : 124}H210V166`)}
            {fio(`M${comum ? 297 : 309} ${comum ? 150 : 112}V${comum ? 158 : 124}H420V166`)}
          </>
        ) : (
          fio('M300 74V166')
        )}
        {fio(`M${cx} 208V216`)}
        {fio(`M${cx - 10} 250V238H80V256`)}
        {fio(`M${cx} 246V256`)}
        {fio(`M${cx + 10} 250V238H${limitador ? 350 : 520}V256`, comum)}
        {comum && <Porta x={300} y={62} tipo="OU" />}
        {limitador && <Porta x={comum ? 292 : 300} y={comum ? 112 : 74} tipo="E" />}
        <Porta x={cx} y={212} tipo="OU" />
        <Caixa
          x={300}
          y={4}
          w={220}
          t="Água passa de 90 °C"
          p={`${umEm(topo)} por ano`}
          tom={topo > 1e-5 ? 'm53__no--ruim' : 'm53__no--ok'}
        />
        <Caixa x={cx} y={166} w={170} t="Controle falha ligado" p={umEm(controle)} />
        {limitador && <Caixa x={420} y={166} w={150} t="Limitador falha" p={umEm(p.limitador)} />}
        <Caixa x={80} y={256} t="Sensor lê baixo" p={umEm(p.sensor)} />
        <Caixa x={cx === 300 ? 300 : 215} y={256} t="Firmware trava" p={umEm(p.firmware)} />
        <Caixa
          x={limitador ? 350 : 520}
          y={256}
          t="Relé cola"
          p={umEm(p.rele)}
          tom={comum ? 'm53__no--ruim' : ''}
        />
        {comum && (
          <text x="524" y="200" className="m53__nota">
            causa
            <tspan x="524" dy="14">
              comum
            </tspan>
          </text>
        )}
      </svg>
    </div>
  );
}
