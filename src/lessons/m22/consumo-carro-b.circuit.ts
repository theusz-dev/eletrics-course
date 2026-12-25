import { carCircuit } from './oficina-carro';

/** 22.9, car B. The answer is in the workshop: do not repeat it in a label. */
export default carCircuit({
  id: 'm22/consumo-carro-b',
  letter: 'B',
  loads: [840, 21, 1000000],
  alternator: 1000000,
  total: [0.61, 0.66],
  proof: {
    open: 'S2',
    below: [0.012, 0.018],
    description: 'Tirando o F2, o consumo quase some: o defeito está no circuito do rádio.',
  },
});
