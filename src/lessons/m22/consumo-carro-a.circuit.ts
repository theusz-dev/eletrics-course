import { carCircuit } from './oficina-carro';

/** 22.9, car A. The answer is in the workshop: do not repeat it in a label. */
export default carCircuit({
  id: 'm22/consumo-carro-a',
  letter: 'A',
  loads: [840, 840, 30],
  alternator: 1000000,
  total: [0.43, 0.47],
  proof: {
    open: 'S3',
    below: [0.025, 0.035],
    description: 'Tirando o F3, o consumo volta ao normal: o defeito está na luz do porta-malas.',
  },
});
