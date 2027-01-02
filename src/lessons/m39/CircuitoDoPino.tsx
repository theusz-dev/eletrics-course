/*
 * Lesson 39.4: the circuit behind the numbers. The pin drawn from the inside
 * (two switches and about 50 Ω), what is connected to it, and the path of the
 * current with dashes that run along it. Decorative: the widget says in text
 * what the drawing shows.
 */
import type { Carga, Driver, Entrada, Veredito } from './pinos';

type XY = readonly [number, number];
const line = (...p: XY[]) => `M${p.map(([x, y]) => `${x} ${y}`).join('L')}`;

function Resistor({ x, y, label, v }: { x: number; y: number; label: string; v?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x={v ? -9 : -22}
        y={v ? -22 : -9}
        width={v ? 18 : 44}
        height={v ? 44 : 18}
        rx="2"
        className="m39-cir__part"
      />
      <text
        x={v ? 15 : 0}
        y={v ? 4 : -16}
        textAnchor={v ? 'start' : 'middle'}
        className="m39-cir__text"
      >
        {label}
      </text>
    </g>
  );
}

const Gnd = ({ x, y }: { x: number; y: number }) => (
  <path
    d={`M${x} ${y}v8M${x - 13} ${y + 8}h26M${x - 8} ${y + 13}h16M${x - 3} ${y + 18}h6`}
    className="m39-cir__wire"
  />
);
const Vcc = ({ x, y, label }: { x: number; y: number; label: string }) => (
  <g>
    <path d={`M${x} ${y}v-8M${x - 12} ${y - 8}h24`} className="m39-cir__wire" />
    <text x={x} y={y - 14} textAnchor="middle" className="m39-cir__text m39-cir__text--forte">
      {label}
    </text>
  </g>
);

/** Diode pointing down (or up), centred. */
const Diodo = ({ x, y, up }: { x: number; y: number; up?: boolean }) => (
  <g transform={`translate(${x} ${y})${up ? ' rotate(180)' : ''}`}>
    <path d="M-10 -9h20L0 8Z" className="m39-cir__part" />
    <path d="M-10 9h20" className="m39-cir__wire" />
  </g>
);

/** The load, vertical, 60 high, centred on (x, y). */
function CargaDesenho({
  x,
  y,
  carga,
  acesa,
}: {
  x: number;
  y: number;
  carga: Carga;
  acesa: boolean;
}) {
  if (carga === 'led')
    return (
      <g>
        {acesa && <circle cx={x} cy={y} r="24" className="m39-cir__brilho" />}
        <Diodo x={x} y={y} />
        <path
          d={`M${x + 14} ${y - 4}l11 -9m-5 -1l6 0l-1 6M${x + 16} ${y + 6}l11 -9m-5 -1l6 0l-1 6`}
          className="m39-cir__fino"
        />
        <text x={x + 34} y={y + 4} className="m39-cir__text">
          LED
        </text>
      </g>
    );
  if (carga === 'rele')
    return (
      <g>
        <rect x={x - 12} y={y - 24} width="24" height="48" rx="2" className="m39-cir__part" />
        <path d={`M${x - 12} ${y + 10}l24 -20`} className="m39-cir__fino" />
        <path d={`M${x + 12} ${y}h16`} className="m39-cir__tracejado" />
        <path
          d={`M${x + 36} ${y + 24}v-14${acesa ? 'l0 -22' : 'l14 -20'}M${x + 36} ${y - 12}v-14`}
          className="m39-cir__wire"
        />
        <text x={x + 56} y={y - 2} className="m39-cir__text">
          relé
        </text>
        <text x={x + 56} y={y + 13} className="m39-cir__text">
          {acesa ? 'fechado' : 'aberto'}
        </text>
      </g>
    );
  return (
    <g>
      <rect x={x - 13} y={y - 30} width="26" height="60" rx="3" className="m39-cir__fita" />
      {[-20, 0, 20].map((d) => (
        <g key={d}>
          {acesa && <circle cx={x} cy={y + d} r="13" className="m39-cir__brilho" />}
          <rect
            x={x - 6}
            y={y + d - 5}
            width="12"
            height="10"
            rx="2"
            className={acesa ? 'm39-cir__led m39-cir__led--on' : 'm39-cir__led'}
          />
        </g>
      ))}
      <text x={x + 22} y={y + 4} className="m39-cir__text">
        fita 12 V
      </text>
    </g>
  );
}

/** The output stage: two switches, VDD on top, and the 50 Ω of the pin. */
function Chip({ saida, pino }: { saida: boolean; pino: string }) {
  return (
    <g>
      <rect x="12" y="14" width="158" height="212" rx="8" className="m39-cir__chip" />
      <text x="24" y="34" className="m39-cir__text">
        microcontrolador
      </text>
      {saida ? (
        <>
          <Vcc x={60} y={76} label="VDD 3,3 V" />
          <path d={line([60, 76], [60, 90], [60, 106], [60, 122])} className="m39-cir__wire" />
          <circle cx="60" cy="90" r="3" className="m39-cir__no" />
          <circle cx="60" cy="106" r="3" className="m39-cir__no" />
          <path d={line([60, 122], [60, 140])} className="m39-cir__wire" />
          <path d={line([60, 140], [74, 156])} className="m39-cir__wire" />
          <circle cx="60" cy="140" r="3" className="m39-cir__no" />
          <circle cx="60" cy="158" r="3" className="m39-cir__no" />
          <path d={line([60, 158], [60, 176])} className="m39-cir__wire" />
          <Gnd x={60} y={176} />
          <path d={line([60, 122], [170, 122])} className="m39-cir__wire" />
          <Resistor x={118} y={122} label="50 Ω" />
        </>
      ) : (
        <>
          <Vcc x={112} y={76} label="VDD 3,3 V" />
          <path d={line([112, 76], [112, 168])} className="m39-cir__wire" />
          <Diodo x={112} y={98} up />
          <Diodo x={112} y={148} up />
          <Gnd x={112} y={168} />
          <path d={line([40, 122], [170, 122])} className="m39-cir__wire" />
          <path d="M40 108v28l-22 -14Z" className="m39-cir__part" />
        </>
      )}
      <rect x="164" y="115" width="14" height="14" rx="2" className="m39-cir__pad" />
      <text x="171" y="108" textAnchor="middle" className="m39-cir__text m39-cir__text--forte">
        {pino}
      </text>
    </g>
  );
}

const Fluxo = ({ d, nivel }: { d: string; nivel: Veredito }) => (
  <path d={d} className="m39-cir__fluxo" data-nivel={nivel} />
);

export function CircuitoDeSaida({
  carga,
  driver,
  rLed,
  diodo,
  funciona,
  veredito,
}: {
  carga: Carga;
  driver: Driver;
  rLed: string | null;
  diodo: boolean;
  funciona: boolean;
  veredito: Veredito;
}) {
  const X = 330;
  const npn = driver === 'npn';
  const alim = carga === 'fita' ? '12 V' : carga === 'led' ? '3,3 V' : '5 V';
  const yCarga = carga === 'led' ? 100 : 80;
  return (
    <svg viewBox="0 0 520 240" className="m39-cir" aria-hidden="true">
      <Chip saida pino="PA5" />
      {driver === 'direto' ? (
        <>
          <path
            d={line([178, 122], [200, 122], [200, 70], [X, 70], [X, 190])}
            className="m39-cir__wire"
          />
          {carga === 'led' && rLed && <Resistor x={264} y={70} label={rLed} />}
          {carga !== 'fita' && (
            <Fluxo
              d={line([60, 76], [60, 122], [200, 122], [200, 70], [X, 70], [X, 190])}
              nivel={veredito}
            />
          )}
          <CargaDesenho x={X} y={130} carga={carga} acesa={funciona} />
          <Gnd x={X} y={190} />
        </>
      ) : (
        <>
          <Vcc x={X} y={30} label={alim} />
          <path d={line([X, 30], [X, 136])} className="m39-cir__wire" />
          <path
            d={line([178, 122], [200, 122], [200, 160], [300, 160])}
            className="m39-cir__wire"
          />
          <Resistor x={246} y={160} label={npn ? '1 kΩ' : '100 Ω'} />
          <circle cx={318} cy={160} r="27" className="m39-cir__part" />
          {npn ? (
            <>
              <path
                d="M300 160h10M310 144v32M310 152L330 138V130M310 168L330 182V196"
                className="m39-cir__wire"
              />
              <path d="M329 181l-10 -1l6 -8Z" className="m39-cir__cheio" />
            </>
          ) : (
            <>
              <path
                d="M300 160h6M306 146v28M313 144v9M313 156v8M313 167v9M313 148H330V130M313 172H330V196M313 160H330V172"
                className="m39-cir__wire"
              />
              <path d="M314 160l8 -4v8Z" className="m39-cir__cheio" />
            </>
          )}
          <Fluxo d={line([X, 30], [X, 130], [X, 196])} nivel={funciona ? 'ok' : 'nao-funciona'} />
          {carga === 'led' && rLed && <Resistor x={X} y={58} label={rLed} v />}
          {npn && (
            <Fluxo d={line([60, 76], [60, 122], [200, 122], [200, 160], [306, 160])} nivel="ok" />
          )}
          <CargaDesenho x={X} y={yCarga} carga={carga} acesa={funciona} />
          {carga === 'rele' && diodo && (
            <>
              <path
                d={line([X, 42], [X - 50, 42], [X - 50, 120], [X, 120])}
                className="m39-cir__wire"
              />
              <Diodo x={X - 50} y={80} up />
              <text x={X - 66} y={84} textAnchor="end" className="m39-cir__text">
                1N4148
              </text>
            </>
          )}
          <path d={line([X, 190], [X, 200])} className="m39-cir__wire" />
          <Gnd x={X} y={200} />
          <text x={358} y={165} className="m39-cir__text">
            {npn ? 'NPN' : driver === 'mosfet-logico' ? 'MOSFET nível lógico' : 'MOSFET comum'}
          </text>
        </>
      )}
    </svg>
  );
}

export function CircuitoDeEntrada({ entrada, veredito }: { entrada: Entrada; veredito: Veredito }) {
  const injeta = veredito !== 'ok';
  return (
    <svg viewBox="0 0 520 240" className="m39-cir" aria-hidden="true">
      <Chip saida={false} pino="PB0" />
      <path d={line([178, 122], [410, 122])} className="m39-cir__wire" />
      <rect x="410" y="84" width="96" height="76" rx="8" className="m39-cir__chip" />
      <text x="458" y="118" textAnchor="middle" className="m39-cir__text m39-cir__text--forte">
        sensor
      </text>
      <text x="458" y="136" textAnchor="middle" className="m39-cir__text">
        saída de 5 V
      </text>
      {entrada === 'serie' && <Resistor x={294} y={122} label="10 kΩ" />}
      {entrada === 'divisor' && (
        <>
          <Resistor x={340} y={122} label="10 kΩ" />
          <path d={line([270, 122], [270, 200])} className="m39-cir__wire" />
          <circle cx="270" cy="122" r="3.5" className="m39-cir__no" />
          <Resistor x={270} y={164} label="20 kΩ" v />
          <Gnd x={270} y={200} />
        </>
      )}
      {entrada === 'tradutor' && (
        <g>
          <rect x="248" y="88" width="92" height="68" rx="6" className="m39-cir__part" />
          <text x="294" y="118" textAnchor="middle" className="m39-cir__text m39-cir__text--forte">
            tradutor
          </text>
          <text x="294" y="136" textAnchor="middle" className="m39-cir__text">
            3,3 V ◂ 5 V
          </text>
        </g>
      )}
      {injeta && <Fluxo d={line([410, 122], [112, 122], [112, 70])} nivel={veredito} />}
    </svg>
  );
}
