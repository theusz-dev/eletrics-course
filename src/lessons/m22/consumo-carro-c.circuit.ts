import { carCircuit } from './oficina-carro';

/** 22.9, car C. The answer is in the workshop: do not repeat it in a label. */
export default carCircuit({
  id: 'm22/consumo-carro-c',
  letter: 'C',
  loads: [840, 840, 1000000],
  alternator: 30,
  total: [0.43, 0.47],
  proof: {
    open: null,
    below: [0.4, 0.44],
    description:
      'Sem os três fusíveis o consumo continua: o defeito está no que não passa por fusível, o alternador.',
  },
});
