/**
 * Lesson 49.9: build a LoRaWAN field station with Zephyr (soil moisture and
 * rain), test it on native_sim, take it to a board and publish it as a
 * portfolio project. Low voltage only (batteries and USB).
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'estacao-de-campo',
  title: 'Estação de campo LoRaWAN com Zephyr',
  summary:
    'Monte uma estação que mede a umidade do solo e a chuva, manda por LoRaWAN na faixa AU915, dorme entre as medições, aceita configuração pelo ar e sobrevive a falhas de rede e reinícios. Publique como projeto de portfólio.',
  safety: 'baixa-tensao',
  duration: '8 a 16 horas, em três ou quatro sessões',
  tools: [
    'Computador com o SDK do Zephyr e o west instalados (Linux, macOS ou Windows)',
    'Git e uma conta no GitHub (gratuita)',
    'Conta gratuita na The Things Network, ou um servidor ChirpStack próprio',
    'Multímetro; um medidor de perfil de energia ou um amperímetro com faixa de µA, se tiver',
  ],
  materials: [
    'Uma placa suportada pelo Zephyr com rádio LoRa de 915 MHz (por exemplo, uma placa com STM32WL, ou uma placa nRF52 ou STM32 com módulo SX1262 ou SX1276 de 915 MHz)',
    'Antena de 915 MHz com o conector certo (nunca transmita sem antena)',
    'Sensor capacitivo de umidade do solo (saída analógica) e pluviômetro de báscula (contato seco)',
    'Suporte para 2 pilhas AA de lítio, ou a bateria da placa',
    'Acesso a um gateway LoRaWAN AU915: um da rede comunitária perto de você, ou o seu',
    'Caixa plástica com vedação, prensa-cabos e jumpers',
  ],
  sections: [
    {
      title: 'No computador',
      steps: [
        {
          id: 'repositorio',
          title: 'Crie o repositório',
          text: 'Uma aplicação Zephyr fora da árvore do Zephyr, com um manifesto do west que fixa a versão. Quem clonar o repositório compila o mesmo firmware.',
          items: [
            'west.yml: manifesto apontando para uma versão fixa do Zephyr',
            'app/CMakeLists.txt, app/prj.conf e app/src/ (main.c, medicao.c, radio.c, config.c)',
            'app/boards/: um overlay por placa, com o sensor, o pluviômetro e o apelido lora0',
            'app/tests/: testes da codificação da carga e da validação dos comandos, com o Twister',
            'README.md e LICENSE',
          ],
          tip: 'Comece com native_sim: medição e rádio simulados, para testar a lógica sem hardware.',
        },
        {
          id: 'carga',
          title: 'Defina a carga em binário',
          text: [
            'Umidade em centésimos de porcento (uint16_t), chuva em décimos de milímetro desde o último envio (uint16_t), tensão da bateria em dezenas de mV acima de 2 V (uint8_t) e um byte de estado com bits de falha e de configuração recusada. Seis bytes, em little endian.',
            'Escreva a função de codificação e a de decodificação, e um teste que confere as duas.',
          ],
        },
        {
          id: 'threads',
          title: 'Organize as threads',
          items: [
            'Um k_timer dispara a medição no intervalo configurado e agenda um k_work',
            'O trabalho de medição lê o sensor (ligado por um pino só na hora) e põe a leitura numa k_msgq',
            'O pluviômetro conta pulsos por interrupção, com debounce',
            'A thread do rádio esvazia a fila, junta até 4 leituras atrasadas por pacote e chama lorawan_send',
          ],
        },
        {
          id: 'robustez',
          title: 'Prepare para falhar',
          text: 'Use o simulador da aula como lista: cada falha tem de ter uma estratégia no firmware.',
          items: [
            'DevNonce e sessão guardados nas settings, para o join sobreviver a um reinício',
            'Leituras não enviadas guardadas numa fila na flash, e mandadas em lote quando a rede voltar',
            'Downlink de configuração com faixa conferida (5 min a 24 h); valor fora da faixa é recusado',
            'Código de falha no byte de estado quando o sensor não responde, em vez de um valor zerado',
            'Watchdog ligado, com a causa do último reinício no próximo pacote',
          ],
        },
      ],
    },
    {
      title: 'Na placa',
      steps: [
        {
          id: 'antena',
          title: 'Ligue a antena antes de tudo',
          warning:
            'Transmitir sem antena pode queimar o amplificador do rádio. Confira também que o módulo é de 915 MHz e que o firmware usa a região AU915.',
        },
        {
          id: 'join',
          title: 'Cadastre e entre na rede',
          text: 'Cadastre o dispositivo no console da rede (DevEUI, JoinEUI, AppKey) e grave a AppKey na placa fora do código-fonte, por exemplo pelo shell na primeira inicialização. Confira a sub-banda do gateway e a máscara de canais.',
          measure: {
            what: 'Console da rede durante o join',
            expected:
              'Join-request e Join-accept visíveis, e o primeiro uplink com FCnt 0 chegando com RSSI e SNR.',
          },
        },
        {
          id: 'consumo',
          title: 'Meça o consumo',
          text: 'Desconecte o depurador e meça a corrente em sono e o perfil de um ciclo completo. Compare com o orçamento da aula 49.7.',
          measure: {
            what: 'Corrente média num ciclo de 15 min',
            expected:
              'Perto da conta do orçamento (típico: menos de 10 µA em SF7 com 3 µA de sono). Se passar muito, procure o vazamento: divisor de tensão, sensor sempre ligado, pull-up.',
          },
        },
        {
          id: 'falhas',
          title: 'Provoque as falhas',
          items: [
            'Desligue o gateway por 1 hora: as leituras chegam depois, em lote',
            'Mande pelo console um downlink com intervalo 0: a placa recusa',
            'Reinicie a placa no meio da semana: ela volta sem novo join ou com um join aceito',
            'Solte o fio do sensor: o pacote chega com o bit de falha e nenhum valor inventado',
          ],
          warning:
            'Numa rede comunitária, respeite o limite de tempo no ar: teste com intervalos curtos só por pouco tempo.',
        },
        {
          id: 'caixa',
          title: 'Monte para o campo',
          items: [
            'Antena para fora da caixa, na vertical, o mais alto que der',
            'Prensa-cabos nos fios do sensor e do pluviômetro, e um pequeno dreno embaixo da caixa',
            'Caixa longe do sol direto, ou com proteção, pela temperatura das pilhas',
          ],
        },
      ],
    },
    {
      title: 'Portfólio',
      steps: [
        {
          id: 'readme',
          title: 'Escreva o README',
          items: [
            'O que a estação faz, uma foto no campo e um gráfico de uma semana de dados',
            'O formato da carga, byte a byte, e o decodificador para o servidor de rede',
            'O orçamento de energia calculado e o medido, lado a lado',
            'A tabela de falhas: o que acontece, o que o firmware faz e como você testou',
            'Como compilar para native_sim e para a placa, com os comandos exatos',
          ],
        },
        {
          id: 'ci',
          title: 'Rode os testes a cada commit',
          text: 'Um fluxo de CI que compila para native_sim e para a sua placa e roda os testes do Twister. O M45 detalha esse passo.',
        },
      ],
    },
  ],
});
