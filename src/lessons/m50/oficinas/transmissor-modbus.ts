/**
 * Lesson 50.8: build a Modbus RTU temperature transmitter on a real board,
 * test it from the computer and publish it as a portfolio project. Low
 * voltage only (USB power, 5 V RS-485 transceiver).
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'transmissor-modbus',
  title: 'Transmissor de temperatura Modbus RTU, da bancada ao portfólio',
  summary:
    'Monte um transmissor de temperatura com um microcontrolador, um NTC e um transceptor RS-485, escreva o escravo Modbus RTU com o mapa de registradores da aula 50.3, teste pelo computador com um adaptador USB e publique no GitHub com medições.',
  safety: 'baixa-tensao',
  duration: '8 a 14 horas, em três ou quatro sessões',
  tools: [
    'Computador com a ferramenta gratuita da sua placa (STM32CubeIDE, ESP-IDF, PlatformIO ou a IDE do Arduino) e GCC para os testes',
    'Adaptador USB para RS-485 (os baratos, com chip CH340 ou FT232, servem para bancada)',
    'Um mestre Modbus gratuito no computador: mbpoll (linha de comando), QModMaster (janelas) ou um script com pymodbus',
    'Multímetro e, se tiver, osciloscópio ou analisador lógico barato',
    'Git e uma conta no GitHub',
  ],
  materials: [
    'Placa com microcontrolador: STM32 (Nucleo ou Black Pill), ESP32 DevKit ou Arduino Uno',
    'Módulo transceptor RS-485 de 3,3 V ou 5 V, conforme a placa (com isolação, se quiser a versão profissional)',
    'NTC de 10 kΩ (B = 3.950, típico) e resistor de 10 kΩ 1 %',
    'Dois resistores de 120 Ω para as terminações e, se o adaptador não tiver, dois de 560 Ω para a polarização',
    'Par trançado (um par de cabo de rede serve para bancada), protoboard e jumpers',
    'Um LED e um resistor de 330 Ω para o pino de depuração (opcional)',
  ],
  sections: [
    {
      title: 'Hardware',
      steps: [
        {
          id: 'montagem',
          title: 'Monte o sensor e o transceptor',
          text: [
            'NTC e resistor de 10 kΩ em divisor, com o ponto do meio numa entrada analógica. Transceptor com RO na entrada da UART, DI na saída, e DE e /RE juntos num pino de saída.',
            'Ligue A e B do transceptor em A e B do adaptador USB por um par trançado, com 120 Ω em cada ponta. Ligue também o 0 V das duas pontas.',
          ],
          warning:
            'Tudo em baixa tensão, alimentado pela USB. Não ligue o transceptor a bornes de 24 V de painel.',
          measure: {
            what: 'Tensão entre A e B com nada transmitindo',
            expected:
              'Acima de +200 mV se houver polarização (com duas terminações e 560 Ω em 5 V, uns 250 mV). Perto de 0 V sem polarização.',
            how: 'Multímetro em tensão CC, ponta vermelha em A, preta em B.',
          },
        },
        {
          id: 'ntc',
          title: 'Confira o sensor',
          text: 'Leia o ADC num programa de teste e converta para temperatura com a equação do parâmetro B. Compare com um termômetro em temperatura ambiente e na mão.',
          measure: {
            what: 'Tensão no ponto do meio do divisor, a 25 °C',
            expected: 'Metade da alimentação, porque o NTC vale 10 kΩ a 25 °C.',
          },
        },
      ],
    },
    {
      title: 'Firmware',
      steps: [
        {
          id: 'mapa',
          title: 'Escreva o mapa de registradores primeiro',
          text: 'Copie o mapa da aula 50.3 para o README, com tipo, escala, faixa e o endereço nas duas numerações (0 e 30001/40001). Acrescente um registrador de identificação com a versão do mapa e do firmware.',
        },
        {
          id: 'modbus',
          title: 'Implemente o escravo',
          text: 'Separe o módulo Modbus (recebe bytes e devolve a resposta, sem tocar em hardware) da cola com a placa (UART, timer de t3,5 e pino DE). O módulo fica testável no computador, como o parser do 37.11.',
          items: [
            'Recepção por interrupção, timer de t3,5 reiniciado a cada byte, marca de quadro incompleto depois de t1,5',
            'CRC-16 com byte baixo primeiro, conferido antes de tudo',
            'Funções 03, 04, 06 e 16, exceções 1, 2 e 3, silêncio para outro endereço, CRC errado e broadcast',
            'DE desligado na interrupção de transmissão completa (TC), nunca no TXE',
            'Contadores de CRC errado, erro de quadro e overrun da UART em registradores de diagnóstico',
          ],
        },
        {
          id: 'config',
          title: 'Guarde a configuração com segurança',
          text: 'Endereço, taxa, calibração e alarme numa struct em RAM, gravada na flash fora do caminho da resposta, com um CRC da struct e duas cópias alternadas. Ao ligar, use a cópia válida mais nova; se nenhuma for válida, os valores de fábrica.',
          tip: 'Teste arrancando o cabo USB no meio de uma gravação, várias vezes. O transmissor deve sempre voltar com uma configuração válida.',
        },
        {
          id: 'diagnostico',
          title: 'Diagnostique o sensor',
          text: 'Detecte NTC aberto (ADC perto do máximo) e em curto (perto do zero), ligue o bit do registrador de estado e publique uma temperatura claramente inválida, documentada no manual.',
        },
      ],
    },
    {
      title: 'Testes e medições',
      steps: [
        {
          id: 'testes-pc',
          title: 'Teste o módulo Modbus no computador',
          text: 'Testes com os quadros da aula: CRC de 01 04 00 00 00 01 dá 31 CA, a leitura da temperatura, as três exceções, o broadcast e um quadro com um bit trocado.',
          measure: {
            what: 'gcc -Wall -Wextra -Werror -fsanitize=undefined,address src/modbus.c test/test_modbus.c -o teste && ./teste',
            expected: 'Nenhum aviso e todos os testes passando.',
          },
        },
        {
          id: 'mbpoll',
          title: 'Converse com a placa pelo adaptador',
          text: 'Leia e escreva com o mestre do computador. Com o mbpoll, por exemplo, leia o registrador de entrada 0 do endereço 1 a 19.200 bit/s com paridade par. Confira cada valor com o mapa.',
          measure: {
            what: 'mbpoll -m rtu -a 1 -b 19200 -P even -t 3 -r 1 -c 1 /dev/ttyUSB0',
            expected:
              'A temperatura em centésimos de grau, repetida a cada segundo, sem erros de tempo esgotado.',
            how: 'O mbpoll numera os registradores a partir de 1 (-r 1 é o registrador 0). No Windows, a porta é COM3, COM4 etc.',
          },
        },
        {
          id: 'tempo',
          title: 'Meça o pior tempo de resposta',
          text: 'Suba um pino de depuração quando o quadro termina e desça quando o DE é desligado. Deixe o mestre perguntando sem parar por uma hora e registre o maior tempo no osciloscópio (modo de persistência) ou no analisador lógico.',
          measure: {
            what: 'Maior largura do pulso no pino de depuração',
            expected:
              'Poucos milissegundos, e nunca mais que o tempo de resposta que o seu README promete.',
          },
        },
        {
          id: 'calibrar',
          title: 'Calibre em um ponto e documente',
          text: 'Compare com um termômetro de referência, grave o ajuste pelo registrador 2 e registre no README a temperatura antes e depois, e a incerteza que você consegue afirmar.',
        },
      ],
    },
    {
      title: 'Portfólio',
      steps: [
        {
          id: 'readme',
          title: 'Publique com o que um recrutador procura',
          items: [
            'Foto da bancada e esquema (mesmo que desenhado à mão e fotografado)',
            'Mapa de registradores completo, nas duas numerações',
            'Comandos exatos para compilar, testar e ler com o mbpoll',
            'Medições: pior tempo de resposta, contadores de erro depois de uma hora, calibração',
            'Decisões de projeto: por que inteiros com escala, por que gravar depois de responder, por que DE no TC',
            'Limitações conhecidas (por exemplo, sem isolação na versão de bancada)',
          ],
        },
      ],
    },
  ],
});
