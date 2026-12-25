/**
 * Lesson 28.1: radio services a person meets in Brazil, with the band, the
 * channel width and what that means for the antenna. Bands are the usual
 * allocations (Anatel); channel widths are the usual raster of each service.
 */
import { wavelength } from './sinais';

export interface RadioService {
  id: string;
  label: string;
  /** Band edges (Hz). */
  fMin: number;
  fMax: number;
  /** Width of one channel (Hz). */
  channel: number;
  /** What goes through it. */
  use: string;
  /** How it is modulated. */
  modulation: string;
}

export const SERVICES: RadioService[] = [
  {
    id: 'om',
    label: 'Rádio AM (ondas médias)',
    fMin: 530e3,
    fMax: 1700e3,
    channel: 10e3,
    use: 'Notícias, futebol e música; chega longe, principalmente à noite.',
    modulation: 'AM',
  },
  {
    id: 'oc',
    label: 'Ondas curtas (faixa de 49 m)',
    fMin: 5.9e6,
    fMax: 6.2e6,
    channel: 5e3,
    use: 'Emissoras que atravessam continentes, refletidas na ionosfera.',
    modulation: 'AM',
  },
  {
    id: 'fm',
    label: 'Rádio FM',
    fMin: 88e6,
    fMax: 108e6,
    channel: 200e3,
    use: 'Música com som de alta fidelidade e estéreo, alcance de dezenas de quilômetros.',
    modulation: 'FM',
  },
  {
    id: 'efm',
    label: 'FM estendido (antigas emissoras AM)',
    fMin: 76e6,
    fMax: 88e6,
    channel: 200e3,
    use: 'Faixa aberta para as rádios AM que migraram para o FM.',
    modulation: 'FM',
  },
  {
    id: 'aviacao',
    label: 'Rádio de aviação',
    fMin: 118e6,
    fMax: 137e6,
    channel: 25e3,
    use: 'Pilotos e torres de controle.',
    modulation: 'AM',
  },
  {
    id: 'ht',
    label: 'Rádio comunicador de uso livre',
    fMin: 462.5e6,
    fMax: 467.7e6,
    channel: 12.5e3,
    use: 'Os rádios "walkie-talkie" de loja, de baixa potência.',
    modulation: 'FM',
  },
  {
    id: 'tv',
    label: 'TV digital aberta (UHF)',
    fMin: 470e6,
    fMax: 698e6,
    channel: 6e6,
    use: 'Canais 14 a 51, no padrão ISDB-Tb.',
    modulation: 'OFDM com QPSK, 16-QAM ou 64-QAM',
  },
  {
    id: '4g',
    label: 'Celular 4G (faixa de 700 MHz)',
    fMin: 703e6,
    fMax: 803e6,
    channel: 10e6,
    use: 'Internet móvel; a faixa foi tirada da TV analógica.',
    modulation: 'OFDM',
  },
  {
    id: '5g',
    label: 'Celular 5G (faixa de 3,5 GHz)',
    fMin: 3.3e9,
    fMax: 3.7e9,
    channel: 100e6,
    use: 'Internet móvel de alta velocidade, células menores.',
    modulation: 'OFDM até 256-QAM',
  },
];

export function findService(id: string): RadioService {
  const s = SERVICES.find((x) => x.id === id);
  if (!s) throw new Error(`Serviço desconhecido: ${id}`);
  return s;
}

/** Centre of the band (Hz). */
export const centre = (s: RadioService) => (s.fMin + s.fMax) / 2;

/** How many channels fit side by side in the band. */
export const channelCount = (s: RadioService) => Math.floor((s.fMax - s.fMin) / s.channel + 1e-9);

/** Length (m) of a quarter-wave antenna at the centre of the band. */
export const quarterWave = (s: RadioService) => wavelength(centre(s)) / 4;

/**
 * Why audio is not sent straight: a quarter-wave antenna for a 1 kHz tone
 * would be about 75 km long.
 */
export const audioAntenna = (f = 1000) => wavelength(f) / 4;
