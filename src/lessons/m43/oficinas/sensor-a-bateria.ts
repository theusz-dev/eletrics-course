/**
 * Lesson 43.10: a battery ESP32 sensor with MQTT over TLS, OTA with
 * rollback, deep sleep and recovery from every fault of the module,
 * broken on purpose and published as a portfolio project. Low voltage only.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'sensor-a-bateria',
  title: 'Sensor a bateria com ESP32 que não perde dados',
  summary:
    'Construa um sensor de temperatura e umidade a bateria que acorda a cada 5 minutos, guarda as medidas até o broker confirmar, publica por MQTT sobre TLS com certificado próprio, recebe atualizações com rollback e dura mais de um ano. Depois derrube o Wi-Fi, o broker, a energia e a própria atualização de propósito, meça o que sobrevive e publique tudo.',
  safety: 'baixa-tensao',
  duration: '14 a 20 horas, em cinco ou seis sessões',
  tools: [
    'Computador com o ESP-IDF, gratuito, e um broker MQTT local de código aberto (Mosquitto) para os testes',
    'Medidor de corrente: um medidor de energia para embarcados, se tiver; senão, multímetro com faixa de µA e um resistor de 1 Ω com o osciloscópio para os picos',
    'OpenSSL no computador, para criar a autoridade e os certificados de teste',
    'Git e uma conta no GitHub',
  ],
  materials: [
    'Um módulo ESP32 (ou ESP32-C3, ou ESP32-S3) sem placa de desenvolvimento para a versão final, ou uma placa de desenvolvimento em que dê para cortar o LED e alimentar direto no 3,3 V',
    'Sensor de temperatura e umidade I2C do módulo 40',
    'Regulador LDO de baixa corrente quiescente (poucos µA) e capacidade para 500 mA',
    'Duas pilhas AA de lítio com suporte, ou uma célula 18650 com proteção',
    'Capacitor de 470 µF a 1.000 µF junto do módulo, para os picos do rádio, e capacitores de 100 nF',
  ],
  sections: [
    {
      title: 'Infraestrutura de teste',
      steps: [
        {
          id: 'broker-local',
          title: 'Suba um broker com TLS mútuo no computador',
          text: 'Crie com OpenSSL uma autoridade de teste, um certificado para o broker (com o IP ou nome do computador) e um para o dispositivo. Configure o Mosquitto na porta 8883 exigindo certificado de cliente e com uma lista de permissões: o dispositivo só publica e se inscreve em empresa/v1/<seu-id>/#.',
          tip: 'Nunca use estes certificados de teste em produção, e nunca publique as chaves privadas no GitHub. Coloque-as no .gitignore desde o primeiro commit.',
        },
        {
          id: 'servidor-historico',
          title: 'Escreva o assinante que grava o histórico',
          text: 'Um script em Python se inscreve em empresa/v1/+/medida com sessão persistente e QoS 1, descarta repetidas pelo horário da medida e grava num arquivo CSV. É ele que vai contar o que chegou.',
        },
      ],
    },
    {
      title: 'O firmware',
      steps: [
        {
          id: 'ciclo',
          title: 'O ciclo de acordar, medir e dormir',
          text: 'Acorde a cada 5 minutos, leia o sensor, guarde na memória RTC e, a cada 12 medidas (ou com a bateria baixa, ou num comando pendente), conecte e envie. Guarde também na flash, em lotes, com duas cópias e CRC, o que não pode se perder num corte de energia.',
          measure: {
            what: 'A corrente em sono profundo',
            expected: 'Poucas dezenas de µA no máximo, na placa final',
            how: 'Multímetro em série na faixa de µA, com o rádio já dormindo',
          },
        },
        {
          id: 'conexao',
          title: 'Conexão rápida e robusta',
          text: 'Guarde o canal, o BSSID e o último IP; acerte a hora por SNTP antes do TLS e guarde-a na memória RTC; use retomada de sessão TLS. Limite a tentativa de conexão a poucos segundos e, se falhar, desista e tente no próximo despertar, com espera crescente entre tentativas.',
          measure: {
            what: 'O tempo acordado num envio',
            expected: 'Menos de 2 s com o roteador perto; registre o pior caso com sinal fraco',
            how: 'Um pino de depuração alto enquanto acordado, no osciloscópio ou no analisador lógico',
          },
        },
        {
          id: 'mqtt',
          title: 'MQTT com as garantias certas',
          text: 'QoS 1, sessão persistente, última vontade "offline" retida no tópico de estado, "online" retido ao conectar, e apague as medidas do buffer só depois de cada PUBACK. Inscreva-se no próprio tópico de comandos e ignore comandos com mais de 30 s.',
        },
        {
          id: 'ota',
          title: 'Atualização com rollback',
          text: 'Tabela com duas partições de aplicação, rollback ligado no bootloader e imagens assinadas. O autoteste da versão nova conecta ao broker, publica uma medida e baixa um arquivo pequeno pelo caminho da OTA antes de se marcar válida.',
          warning:
            'Guarde a chave privada de assinatura fora do repositório. Quem tiver essa chave consegue instalar qualquer firmware nos seus aparelhos.',
        },
      ],
    },
    {
      title: 'Quebrar de propósito',
      steps: [
        {
          id: 'quatro-falhas',
          title: 'Provoque as quatro falhas do dia ruim',
          text: 'Desligue o roteador por 90 minutos; corte a alimentação no meio de uma gravação na flash (um relé ou um transistor comandado por outro microcontrolador ajuda a acertar o momento); reinicie o broker; e mande uma atualização que trava de propósito (um laço infinito no começo do app_main). Para cada uma, compare o CSV do servidor com as medidas esperadas.',
          measure: {
            what: 'Medidas perdidas em cada falha',
            expected: 'Zero nas três primeiras, no máximo uma na atualização que trava',
            how: 'Conte as linhas do CSV por janela de tempo e compare com uma medida a cada 5 minutos',
          },
        },
        {
          id: 'bateria',
          title: 'Meça a energia de um ciclo completo',
          text: 'Com o medidor de energia (ou o resistor de 1 Ω e o osciloscópio), capture um ciclo com envio e um sem. Monte o orçamento de energia com os valores medidos e calcule a duração das pilhas. Repita com o roteador longe, para o caso ruim.',
          measure: {
            what: 'A duração estimada da bateria',
            expected:
              'Mais de um ano com duas AA de lítio, medida a cada 5 minutos, envio a cada hora',
            how: 'Planilha com as fases medidas, como na aula de energia',
          },
        },
      ],
    },
    {
      title: 'Publicar',
      steps: [
        {
          id: 'repositorio',
          title: 'Monte o repositório',
          text: 'Publique o firmware, o script do servidor, a configuração do broker (sem chaves), o esquema elétrico da placa, a tabela de partições comentada, a árvore de tópicos, o orçamento de energia medido com as capturas de corrente e um relatório das quatro falhas, com o CSV antes e depois de cada defesa.',
          items: [
            'README com foto, diagrama de blocos e a árvore de tópicos',
            'Capturas de corrente do ciclo com e sem envio',
            'Tabela das quatro falhas: o que aconteceu, quantas medidas se perderam, qual defesa resolveu',
            'Instruções para gerar os próprios certificados de teste',
          ],
        },
      ],
    },
  ],
});
