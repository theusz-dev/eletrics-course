/**
 * Lesson 39.9: bring-up of a sensor board, from the first power-up to the
 * firmware running, with a bench log and measurements, published as a
 * portfolio project. Low voltage only (USB, bench supply at 5 V).
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'bring-up-placa-do-sensor',
  title: 'Bring-up de uma placa com sensor, do primeiro ligar ao firmware rodando',
  summary:
    'Faça o bring-up completo de uma placa com microcontrolador e um sensor I2C: inspeção, resistência, energização com limite de corrente, tensões, sonda, clock, LED, serial, sensor, latência de interrupção e consumo. Escreva o firmware de bring-up, registre tudo e publique como projeto de portfólio.',
  safety: 'baixa-tensao',
  duration: '6 a 10 horas, em três ou quatro sessões',
  tools: [
    'Multímetro com medida de resistência, diodo e corrente (faixas de mA e µA)',
    'Fonte de bancada com limite de corrente (ou um cabo USB com medidor de corrente, no mínimo)',
    'Osciloscópio de dois canais, de bancada ou portátil (um analisador lógico barato serve para os tempos)',
    'Sonda de depuração SWD (ST-LINK, a da própria placa de estudo, ou uma genérica com OpenOCD) ou o gravador da sua placa',
    'Lupa ou microscópio de bancada (a câmera do celular com zoom ajuda)',
    'Computador com a ferramenta de desenvolvimento da placa e um terminal serial',
  ],
  materials: [
    'Uma placa com microcontrolador: a placa que você projetou no M24, uma placa de estudo com STM32 (Black Pill ou Nucleo) ou um ESP32 DevKit',
    'Um módulo de sensor I2C de 3,3 V (temperatura e umidade, ou pressão)',
    'Um LED, um resistor de 330 Ω, um botão e um resistor de 10 kΩ',
    'Protoboard, jumpers e dois resistores de 4,7 kΩ (se o módulo do sensor não tiver pull-ups)',
  ],
  sections: [
    {
      title: 'Preparar',
      steps: [
        {
          id: 'tabela-de-pinos',
          title: 'Monte a tabela de pinos e o board.h',
          text: 'Com o esquema da sua placa (ou o da placa de estudo, que o fabricante publica), monte a tabela da aula 39.1: pino, rede, função, configuração, nível ativo e observações. Transforme-a no board.h.',
          tip: 'Se a placa é de estudo, desenhe você mesmo o esquema da montagem na protoboard. Ele vai para o README.',
        },
        {
          id: 'lista',
          title: 'Escreva a lista de verificação',
          text: 'Um arquivo bringup/checklist.md com os passos da aula 39.7 e o valor esperado de cada medida: resistência mínima entre 3V3 e GND, corrente com o chip vazio, tensões, frequência do clock.',
        },
        {
          id: 'firmware-de-bring-up',
          title: 'Escreva o firmware de bring-up',
          text: [
            'Use o parser de comandos da oficina 37.11. Acrescente os comandos CLOCK (fonte e frequência), I2C SCAN, SENSOR ID, LED, BOTAO, RESET? (causa do último reset) e SONO.',
            'Cada comando responde com o que fez e o resultado, numa linha.',
          ],
        },
      ],
    },
    {
      title: 'Antes de energizar',
      steps: [
        {
          id: 'inspecao',
          title: 'Faça a inspeção visual',
          text: 'Com a lupa, procure pontes de solda, componentes invertidos e faltando. Fotografe o que encontrar.',
        },
        {
          id: 'resistencia',
          title: 'Meça a resistência das alimentações',
          text: 'Sem energia, meça do 3V3 ao GND e da entrada (5 V) ao GND.',
          measure: {
            what: 'Resistência entre 3V3 e GND',
            expected:
              'Centenas de ohms ou mais, subindo devagar. Abaixo de uns 10 Ω e parado é curto: não energize.',
          },
          warning:
            'Com a placa numa bateria de lítio, nunca deixe as pontas do multímetro em curto nos terminais da bateria.',
        },
      ],
    },
    {
      title: 'Energizar e conferir',
      steps: [
        {
          id: 'energizar',
          title: 'Energize com limite de corrente',
          text: 'Fonte em 5 V com limite de 100 mA, no lugar do USB. Anote a corrente com a placa parada.',
          measure: {
            what: 'Corrente com o chip sem programa (ou com o programa de fábrica)',
            expected:
              'Dezenas de miliampères no máximo. Se a fonte entrar em limite, desligue e volte ao passo da resistência.',
          },
          model: {
            part: 'bench-power-supply',
            props: { voltage: 5, current: 0.012, on: true, mode: 'CV' },
          },
        },
        {
          id: 'tensoes',
          title: 'Meça as tensões',
          text: 'Saída do regulador, VDDA (se houver) e a tensão nos pinos de alimentação do chip, com a ponta preta no terra da placa.',
          measure: { what: 'Tensão do 3V3', expected: 'Entre 3,2 V e 3,4 V.' },
        },
        {
          id: 'sonda',
          title: 'Conecte a sonda',
          text: 'Leia o identificador do chip com a ferramenta de depuração (ou conecte o gravador, no ESP32). Grave o firmware de bring-up.',
        },
        {
          id: 'clock',
          title: 'Confira o clock',
          text: 'Mande CLOCK pela serial. Se o chip tiver saída de clock (MCO), meça com o osciloscópio.',
          measure: {
            what: 'Frequência no MCO ou resposta do comando CLOCK',
            expected: 'A frequência do cristal do board.h, e "HSE ok".',
          },
        },
      ],
    },
    {
      title: 'Periféricos e medições',
      steps: [
        {
          id: 'led-e-botao',
          title: 'Teste o LED e o botão',
          text: 'LED 1 e LED 0 acendem e apagam; BOTAO mostra 0 e 1 conforme você aperta. Confira o nível ativo com o board.h.',
        },
        {
          id: 'sensor',
          title: 'Teste o sensor',
          text: 'I2C SCAN deve mostrar o endereço do sensor; SENSOR ID, o identificador da folha de dados. Meça SDA e SCL no osciloscópio e fotografe uma transação.',
          measure: {
            what: 'Tempo de subida da borda do SDA',
            expected:
              'Bem menor que um décimo do período do clock I2C (para 100 kHz, bem menos que 1 µs).',
          },
        },
        {
          id: 'latencia',
          title: 'Meça a latência da interrupção do botão',
          text: 'Pino de depuração na interrupção do botão (aula 39.5). CH1 no botão, CH2 no pino, gatilho na borda do CH1, persistência ligada. Aperte o botão umas 50 vezes.',
          measure: {
            what: 'Latência mínima e máxima, e duração da interrupção',
            expected:
              'Perto de 12 a 20 ciclos de clock no melhor caso num Cortex-M; a duração depende do seu código.',
          },
        },
        {
          id: 'consumo',
          title: 'Meça o consumo dormindo',
          text: 'Mande SONO e meça a corrente em série, na faixa de µA, com um jumper de desvio para não derrubar a placa ao acordar (aula 39.6). Compare com a folha de dados e explique a diferença.',
          tip: 'Em placas de estudo, o LED de alimentação e o regulador costumam dominar o consumo. Medir e explicar isso já é um bom resultado.',
        },
      ],
    },
    {
      title: 'Publicar',
      steps: [
        {
          id: 'registro',
          title: 'Feche o registro de bring-up',
          text: 'Um arquivo por placa em bringup/registros/, com cada medida, cada defeito, a correção e uma linha de "ação para a próxima revisão".',
        },
        {
          id: 'readme',
          title: 'Escreva o README',
          text: 'O modelo da aula: o que é, esquema, tabela de pinos, como compilar e gravar, a lista de comandos do firmware de bring-up, as medições com fotos do osciloscópio e o que você aprendeu.',
          items: [
            'Uma foto da bancada com a placa, a fonte e o osciloscópio',
            'A captura da transação I2C e a da latência da interrupção',
            'A tabela de consumo: esperado, medido e a explicação da diferença',
            'O registro de bring-up de pelo menos uma placa',
          ],
        },
      ],
    },
  ],
});
