/**
 * Lesson 35.10: CMOS gates on a breadboard, with two classic 4000-series
 * chips: the 4069 (six inverters) and the 4011 (four two-input NAND gates).
 * Pinouts are the standard ones of both families (VSS on pin 7, VDD on
 * pin 14). Supply: 5 V from a USB charger module or three AA cells (4,5 V).
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'portas-cmos',
  title: 'Portas CMOS na protoboard',
  summary:
    'Monte um inversor e uma porta NAND com chips CMOS da série 4000, meça a curva de transferência, veja a corrente subir só na troca de estado e descubra o que acontece com uma entrada solta.',
  safety: 'baixa-tensao',
  duration: '1 a 2 horas',
  tools: [
    'Multímetro com escala de tensão CC e de corrente em mA (ou µA)',
    'Protoboard e jumpers',
    'Pulseira antiestática, ou uma superfície de metal aterrada para tocar antes de pegar os chips',
  ],
  materials: [
    'Um CI 4069 (seis inversores) e um CI 4011 (quatro portas NAND), em encapsulamento DIP-14',
    'Fonte de 5 V (módulo USB de protoboard) ou suporte para três pilhas AA',
    'Potenciômetro de 10 kΩ',
    'Dois resistores de 10 kΩ, um de 1 kΩ e um LED',
    'Dois botões de pressão pequenos (tácteis)',
    'Capacitor cerâmico de 100 nF',
  ],
  sections: [
    {
      title: 'Preparar',
      steps: [
        {
          id: 'estatica',
          title: 'Descarregue a eletricidade estática',
          text: [
            'Chips CMOS têm portas com óxido finíssimo. Toque numa parte de metal aterrada, ou ponha a pulseira, antes de tirar os chips da espuma ou do tubo antiestático.',
            'Segure o chip pelo corpo, não pelas pernas, e não trabalhe sobre carpete ou de blusa de lã.',
          ],
          warning:
            'Um choque de estática que você nem sente pode danificar a entrada do chip sem matá-lo: ele passa a funcionar mal ou a esquentar depois.',
        },
        {
          id: 'alimentacao',
          title: 'Ligue a alimentação nos trilhos da protoboard',
          text: 'Positivo de 5 V no trilho vermelho, negativo no azul. Meça antes de pôr qualquer chip: entre 4,5 V e 5,2 V está bom.',
          measure: { what: 'Tensão entre os trilhos', expected: '4,5 V a 5,2 V' },
        },
        {
          id: 'chip-4069',
          title: 'Encaixe o 4069 sobre o vão central',
          text: [
            'O pino 1 fica à esquerda do chanfro (ou ao lado da bolinha). Pino 14 no positivo, pino 7 no negativo.',
            'Ponha o capacitor de 100 nF entre os pinos 14 e 7, o mais perto possível do chip: ele segura a tensão nos instantes de troca.',
          ],
        },
        {
          id: 'entradas-sobrando',
          title: 'Prenda as entradas que não vai usar',
          text: 'Ligue as entradas dos inversores que sobram (pinos 3, 5, 9, 11 e 13) ao negativo. Entrada CMOS nunca fica solta: ela flutua, o inversor fica no meio do caminho e puxa corrente.',
        },
      ],
    },
    {
      title: 'O inversor',
      steps: [
        {
          id: 'curva',
          title: 'Meça a curva de transferência',
          text: [
            'Ligue o potenciômetro entre o positivo e o negativo e o cursor dele no pino 1 (entrada). O pino 2 é a saída.',
            'Gire o potenciômetro aos poucos e anote, de 0,5 V em 0,5 V na entrada, a tensão na saída.',
          ],
          measure: {
            what: 'Saída do inversor (pino 2)',
            expected:
              'Perto de 5 V com a entrada abaixo de cerca de 2 V; perto de 0 V acima de cerca de 3 V; a virada acontece perto da metade da alimentação',
          },
          tip: 'A virada do 4069 é suave porque ele tem um só par de transistores por inversor. Num chip com saída reforçada, ela é quase vertical.',
        },
        {
          id: 'corrente',
          title: 'Veja a corrente subir no meio',
          text: [
            'Desligue a alimentação, abra o fio do positivo e ponha o multímetro na escala de mA em série com ele. Religue.',
            'Com a entrada em 0 V ou em 5 V, a corrente fica perto de zero. Gire devagar até o meio e veja a corrente subir.',
          ],
          measure: {
            what: 'Corrente da alimentação',
            expected:
              'Praticamente zero nas pontas; da ordem de centenas de microampères a alguns miliampères perto da metade (varia de um chip para outro)',
          },
        },
        {
          id: 'entrada-solta',
          title: 'Solte a entrada e observe',
          text: 'Tire o fio do potenciômetro do pino 1, deixando a entrada no ar. Aproxime a mão do chip e afaste. A saída pode trocar de estado sozinha ou ficar num valor intermediário, e a corrente pode subir.',
          tip: 'É o defeito de "botão fantasma" de tantos aparelhos: uma entrada sem resistor de pull-up ou pull-down.',
        },
      ],
    },
    {
      title: 'A porta NAND',
      steps: [
        {
          id: 'chip-4011',
          title: 'Monte o 4011 com dois botões',
          text: [
            'Desligue a alimentação e troque o 4069 pelo 4011, com o mesmo capacitor. Pino 14 no positivo, pino 7 no negativo.',
            'As entradas da primeira porta são os pinos 1 e 2; a saída é o pino 3. Ligue cada entrada ao negativo por um resistor de 10 kΩ (pull-down) e ao positivo por um botão.',
            'Saída: pino 3, resistor de 1 kΩ, LED, negativo.',
          ],
        },
        {
          id: 'tabela',
          title: 'Confira a tabela-verdade',
          items: [
            'Nenhum botão apertado: LED aceso',
            'Só o botão A: LED aceso',
            'Só o botão B: LED aceso',
            'Os dois juntos: LED apagado',
          ],
          measure: { what: 'Saída com os dois botões apertados', expected: 'Perto de 0 V' },
        },
        {
          id: 'porta-and',
          title: 'Faça uma porta AND com duas NAND',
          text: [
            'Prenda as entradas das portas que sobram (pinos 8, 9, 12 e 13) no negativo.',
            'Ligue os pinos 5 e 6 juntos ao pino 3. Uma NAND com as entradas juntas é uma porta NOT, então a saída da segunda porta, no pino 4, é a AND dos dois botões.',
            'Passe o resistor e o LED para o pino 4: agora o LED só acende com os dois botões apertados.',
          ],
        },
      ],
    },
  ],
});
