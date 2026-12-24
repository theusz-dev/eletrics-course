/*
 * Lesson 24.5: the manufacturing package of the study board. The student
 * turns layers on and off (drawn from the files themselves), reads the text
 * of each file, downloads the package and then inspects packages that have
 * a problem, before sending one to the factory.
 */
import { useId, useMemo, useState } from 'react';
import Viewer from '../../three/core/Viewer';
import { DRIVER_BOARD } from '../../three/parts/_driver-board-layout';
import { meta as boardMeta } from '../../three/parts/relay-driver-board';
import {
  gerberFiles,
  LAYER_INFO,
  LAYERS,
  parseDrill,
  parseGerber,
  zip,
  type Defect,
  type LayerId,
  type Shape,
} from './gerber';
import type { Point } from '../../three/pcb/layout';
import '../m00/widget.css';
import './m24.css';

const PACKAGES: { id: string; defect: Defect }[] = [
  { id: 'A', defect: 'sem-mascara' },
  { id: 'B', defect: 'nenhum' },
  { id: 'C', defect: 'sem-fendas' },
  { id: 'D', defect: 'furos-faltando' },
];

const ANSWERS: { value: Defect; label: string; why: string }[] = [
  {
    value: 'nenhum',
    label: 'Nada: pode mandar fabricar',
    why: 'Todas as camadas têm conteúdo, as fendas estão no contorno e há furos para as ilhas e para os parafusos.',
  },
  {
    value: 'sem-mascara',
    label: 'A máscara de cima saiu vazia',
    why: 'O arquivo de máscara lista as aberturas na tinta. Vazio, a fábrica pinta a face inteira, por cima das ilhas, e nada pode ser soldado ali.',
  },
  {
    value: 'sem-fendas',
    label: 'Faltam as fendas de isolação',
    why: 'As fendas vão no arquivo de contorno. Sem elas a placa chega inteira entre o pino comum do relé e os pinos da bobina.',
  },
  {
    value: 'furos-faltando',
    label: 'Faltam furos na furação',
    why: 'Os quatro furos de fixação de 3,2 mm não estão no arquivo de furação, e a placa não teria onde ser parafusada.',
  },
];

const path = (points: Point[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');

function Draw({ shapes, color }: { shapes: Shape[]; color: string }) {
  return (
    <>
      {shapes.map((s, i) => {
        const fill = s.dark ? color : '#05080a';
        if (s.kind === 'circle')
          return <circle key={i} cx={s.at[0]} cy={s.at[1]} r={s.d / 2} fill={fill} />;
        if (s.kind === 'rect')
          return (
            <rect
              key={i}
              x={s.at[0] - s.size[0] / 2}
              y={s.at[1] - s.size[1] / 2}
              width={s.size[0]}
              height={s.size[1]}
              fill={fill}
            />
          );
        if (s.kind === 'region') return <path key={i} d={`${path(s.points)}Z`} fill={fill} />;
        return (
          <path
            key={i}
            d={path(s.points)}
            fill="none"
            stroke={fill}
            strokeWidth={s.width}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}
    </>
  );
}

function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const INITIAL: LayerId[] = ['B_Cu', 'F_Cu', 'F_Silkscreen', 'Edge_Cuts'];

export default function CamadasGerber({ poster }: { poster?: string }) {
  const id = useId();
  const [visible, setVisible] = useState<LayerId[]>(INITIAL);
  const [chosen, setChosen] = useState('A');
  const [answers, setAnswers] = useState<Record<string, Defect>>({});
  const [code, setCode] = useState<LayerId>('F_Cu');
  const [show3d, setShow3d] = useState(false);

  const pack = PACKAGES.find((p) => p.id === chosen)!;
  const files = useMemo(() => gerberFiles({ defect: pack.defect }), [pack.defect]);
  const answer = answers[chosen];
  const right = answer === pack.defect;

  const downloadAll = () =>
    download(
      'modulo-rele-gerber.zip',
      zip(
        Object.entries(gerberFiles()).map(([layer, content]) => ({
          name: LAYER_INFO[layer as LayerId].file,
          content,
        })),
      ),
      'application/zip',
    );

  return (
    <section className="lw camadas" aria-labelledby={`${id}-title`}>
      <div className="lw__head">
        <p className="lw__kicker">Visualizador de Gerber</p>
        <h3 className="lw__title" id={`${id}-title`}>
          Qual pacote pode ir para a fábrica?
        </h3>
        <p className="lw__lead">
          São quatro pacotes da mesma placa e só um está certo. Ligue e desligue as camadas, ache o
          que há de errado em cada um e responda.
        </p>
      </div>
      <div className="lw__body">
        <fieldset className="lw__group">
          <legend className="lw__legend">Pacote</legend>
          <div className="lw__choices">
            {PACKAGES.map((p) => (
              <label key={p.id} className="lw__choice">
                <input
                  type="radio"
                  name={`${id}-pacote`}
                  checked={chosen === p.id}
                  onChange={() => setChosen(p.id)}
                />
                Pacote {p.id}
                {answers[p.id] !== undefined && (answers[p.id] === p.defect ? ' ✓' : ' ✗')}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="camadas__desenho">
          <svg
            viewBox={`-1 -1 ${DRIVER_BOARD.width + 2} ${DRIVER_BOARD.height + 2}`}
            role="img"
            aria-label={`Camadas ligadas do pacote ${chosen}: ${visible.map((l) => LAYER_INFO[l].label).join(', ') || 'nenhuma'}.`}
          >
            {LAYERS.filter((l) => visible.includes(l)).map((layer) => (
              <g key={layer} data-layer={layer} opacity={0.85}>
                {layer === 'Drill' ? (
                  parseDrill(files.Drill).map((h, i) => (
                    <circle
                      key={i}
                      cx={h.at[0]}
                      cy={h.at[1]}
                      r={h.d / 2}
                      fill={LAYER_INFO.Drill.color}
                    />
                  ))
                ) : (
                  <Draw shapes={parseGerber(files[layer])} color={LAYER_INFO[layer].color} />
                )}
              </g>
            ))}
          </svg>
        </div>

        <fieldset className="lw__group camadas__arquivos">
          <legend className="lw__legend">Camadas</legend>
          {LAYERS.map((layer) => (
            <label key={layer} className="lw__check">
              <input
                type="checkbox"
                checked={visible.includes(layer)}
                onChange={(e) =>
                  setVisible((v) =>
                    e.target.checked ? [...v, layer] : v.filter((x) => x !== layer),
                  )
                }
              />
              <span
                className="camadas__swatch"
                style={{ background: LAYER_INFO[layer].color }}
                aria-hidden="true"
              />
              {LAYER_INFO[layer].label} ({LAYER_INFO[layer].file})
            </label>
          ))}
        </fieldset>

        <fieldset className="lw__group">
          <legend className="lw__legend">O que há de errado no pacote {chosen}?</legend>
          <div className="lw__choices lw__choices--stack">
            {ANSWERS.map((a) => (
              <label key={a.value} className="lw__choice">
                <input
                  type="radio"
                  name={`${id}-resposta-${chosen}`}
                  checked={answer === a.value}
                  onChange={() => setAnswers((x) => ({ ...x, [chosen]: a.value }))}
                />
                {a.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div aria-live="polite">
          {answer !== undefined && (
            <p className={`lw__status ${right ? 'lw__status--ok' : 'lw__status--danger'}`}>
              <span className="lw__status-dot" aria-hidden="true" />
              <span data-feedback>
                {right
                  ? `Certo. ${ANSWERS.find((a) => a.value === pack.defect)!.why}`
                  : 'Não é isso. Ligue uma camada de cada vez e compare com o pacote que você acha certo.'}
              </span>
            </p>
          )}
        </div>

        <div className="lw__output">
          <div className="camadas__linha">
            <label className="lw__field">
              Ler o texto de um arquivo do pacote {chosen}
              <select value={code} onChange={(e) => setCode(e.target.value as LayerId)}>
                {LAYERS.map((l) => (
                  <option key={l} value={l}>
                    {LAYER_INFO[l].file}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="lw__btn" onClick={downloadAll}>
              Baixar o pacote certo (.zip)
            </button>
          </div>
          <pre className="camadas__codigo" tabIndex={0}>
            {files[code]}
          </pre>
        </div>

        {show3d ? (
          <div className="placa-3d">
            <Viewer
              part="relay-driver-board"
              props={{ assembled: false }}
              explode
              height={340}
              poster={poster}
              label="Modelo 3D: as camadas da placa do pacote certo"
              description={boardMeta.describe?.({ ...boardMeta.defaults, assembled: false })}
            />
          </div>
        ) : (
          <button
            type="button"
            className="lw__btn lw__btn--primary"
            onClick={() => setShow3d(true)}
          >
            Ver as camadas virando placa em 3D
          </button>
        )}
      </div>
    </section>
  );
}
