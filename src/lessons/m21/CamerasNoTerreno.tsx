/*
 * Lesson 21.6: the field of view of a camera over the yard, the detail it gets
 * at a distance and the disk it needs. Logic in cameras.ts.
 * `<CamerasNoTerreno client:visible />`.
 */
import { useId, useState } from 'react';
import Palco from '../../scenes/Palco';
import { formatNumber } from '../../three/core/format';
import { LARGURAS, gigabytes, larguraDaCena, nivel, pixelsPorMetro } from './cameras';
import '../m00/widget.css';
import './m21.css';

export default function CamerasNoTerreno() {
  const id = useId();
  const [angulo, setAngulo] = useState(90);
  const [pixels, setPixels] = useState(1920);
  const [distancia, setDistancia] = useState(5);
  const [mbits, setMbits] = useState(4);
  const [quantas, setQuantas] = useState(2);
  const [dias, setDias] = useState(15);
  const ppm = pixelsPorMetro(pixels, distancia, angulo);
  const n = nivel(ppm);
  const gb = gigabytes(mbits, quantas, dias);

  const faixa = (
    rotulo: string,
    valor: number,
    texto: string,
    min: number,
    max: number,
    mudar: (v: number) => void,
  ) => (
    <label className="lw__range">
      <span className="lw__range-head">
        <span>{rotulo}</span>
        <strong>{texto}</strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={valor}
        onChange={(e) => mudar(Number(e.target.value))}
      />
    </label>
  );

  return (
    <section
      className="lw m21 breakout"
      data-ppm={Math.round(ppm)}
      aria-labelledby={`${id}-titulo`}
    >
      <header className="lw__head">
        <p className="lw__kicker">Explore</p>
        <h3 id={`${id}-titulo`} className="lw__title">
          O que a câmera enxerga
        </h3>
        <p className="lw__lead">Mude a lente e afaste a pessoa.</p>
      </header>
      <div className="lw__body">
        <Palco
          part="scene-camera-yard"
          label="Terreno visto de cima, com a câmera no canto da casa e o campo de visão no chão"
          height={320}
          props={{ angle: angulo, distance: distancia }}
        />
        <div className="lw__controls">
          <label className="lw__field">
            <span>Resolução</span>
            <select value={pixels} onChange={(e) => setPixels(Number(e.target.value))}>
              {Object.entries(LARGURAS).map(([k, v]) => (
                <option key={k} value={v}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          {faixa('Ângulo da lente', angulo, `${angulo}°`, 30, 110, setAngulo)}
          {faixa('Distância da pessoa', distancia, `${distancia} m`, 2, 20, setDistancia)}
        </div>
        <div
          className={`lw__status lw__status--${ppm >= 125 ? 'ok' : ppm >= 25 ? 'warn' : 'danger'}`}
          role="status"
        >
          <span>
            <strong>
              {formatNumber(Math.round(ppm))} pixels por metro:{' '}
              {n ? n.nivel.toLowerCase() : 'nem detectar'}.
            </strong>{' '}
            A imagem cobre {formatNumber(Math.round(larguraDaCena(distancia, angulo) * 10) / 10)} m
            de largura
            {n ? `, e ${n.texto}.` : '.'}
          </span>
        </div>
        <div className="lw__controls">
          {faixa('Taxa de cada câmera', mbits, `${mbits} Mbit/s`, 1, 16, setMbits)}
          {faixa('Câmeras', quantas, String(quantas), 1, 8, setQuantas)}
          {faixa('Dias guardados', dias, `${dias} dias`, 1, 30, setDias)}
        </div>
        <p className="lw__value-label">
          Disco para gravação contínua: {formatNumber(Math.round(gb))} GB
        </p>
      </div>
    </section>
  );
}
