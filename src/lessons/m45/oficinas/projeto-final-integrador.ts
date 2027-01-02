/**
 * Lesson 45.8: the final project of the embedded systems track, a monitoring
 * station with sensors, RTOS, MQTT, OTA, tests and CI. Low voltage only (USB
 * power and sensors at 3,3 V).
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'projeto-final-integrador',
  title: 'Projeto final: estação de monitoramento conectada',
  summary:
    'Construa, do zero e com qualidade de produto, uma estação que mede temperatura, umidade e luz, publica por MQTT, atualiza o firmware pela rede com volta automática, tem testes no computador e CI, e vira o projeto principal do seu portfólio.',
  safety: 'baixa-tensao',
  duration: '40 a 80 horas, em quatro a oito semanas',
  tools: [
    'Computador com Git, uma conta no GitHub e o ESP-IDF (gratuito) ou o PlatformIO',
    'Um broker MQTT: Mosquitto no próprio computador ou num Raspberry Pi',
    'Multímetro',
    'Analisador lógico USB de 8 canais (os genéricos baratos funcionam com o PulseView, gratuito)',
    'Opcional: medidor de consumo USB ou um resistor shunt com o osciloscópio',
  ],
  materials: [
    'Placa de desenvolvimento com ESP32 (DevKit com USB)',
    'Sensor de temperatura e umidade I2C (SHT31, SHT40, AHT20 ou BME280)',
    'Sensor de luz I2C (BH1750 ou VEML7700) ou um LDR com resistor no ADC',
    'Display OLED I2C de 0,96" (opcional)',
    'Um botão, um LED e um resistor de 330 Ω',
    'Protoboard, jumpers e cabo USB de dados',
  ],
  sections: [
    {
      title: 'Semana 1: base do projeto',
      steps: [
        {
          id: 'repositorio',
          title: 'Crie o repositório e o CI antes do código',
          items: [
            'Pastas: app/ (lógica pura), drivers/ (sensores), plataforma/ (ESP-IDF), test/ (testes no computador), docs/',
            'Um fluxo do GitHub Actions que compila o firmware com -Werror e roda os testes a cada push',
            'README com a frase do projeto, o esquema de ligação previsto e a seção "Como compilar"',
          ],
          tip: 'Com o CI pronto no primeiro dia, todo commit já nasce testado. Fazer depois sempre dá mais trabalho.',
        },
        {
          id: 'requisitos',
          title: 'Escreva os requisitos em docs/requisitos.md',
          items: [
            'Medir temperatura, umidade e luz a cada 10 s; publicar a média a cada 60 s',
            'Reconectar sozinho quando o Wi-Fi ou o broker caírem, guardando até 30 leituras enquanto isso',
            'Aceitar comandos por MQTT: intervalo, nome da estação e pedido de atualização',
            'Atualizar pela rede sem risco de ficar sem funcionar',
            'Reiniciar sozinho se travar, e publicar a causa do último reinício',
          ],
        },
      ],
    },
    {
      title: 'Semanas 2 e 3: sensores e tarefas',
      steps: [
        {
          id: 'drivers',
          title: 'Escreva os drivers com interface',
          text: 'Cada sensor com um .h que não depende do ESP-IDF (ler, iniciar, códigos de erro) e um .c que usa o I2C da plataforma. A lógica acima só conhece a interface.',
          measure: {
            what: 'Transação I2C de leitura do sensor de temperatura, com o analisador lógico',
            expected:
              'Endereço do sensor, ACK em todos os bytes e clock perto de 100 kHz ou 400 kHz, conforme configurado.',
          },
        },
        {
          id: 'tarefas',
          title: 'Divida em tarefas do FreeRTOS',
          items: [
            'Tarefa de sensores: lê a cada 10 s e manda a leitura por uma fila',
            'Tarefa de rede: cuida do Wi-Fi e do MQTT, e guarda as leituras num buffer enquanto está sem conexão',
            'Tarefa de interface: botão, LED de estado e display',
            'Watchdog de tarefas: cada uma avisa que está viva; se uma parar, a placa reinicia',
          ],
          measure: {
            what: 'Maior uso de pilha de cada tarefa (uxTaskGetStackHighWaterMark) depois de uma hora rodando',
            expected: 'Sobra de pelo menos 25 % em cada uma. Anote os números no README.',
          },
        },
        {
          id: 'testes',
          title: 'Teste a lógica no computador',
          items: [
            'Média e filtro das leituras, com casos de borda (nenhuma leitura, leitura fora da faixa)',
            'Máquina de estados da conexão (desconectado, conectando, conectado, erro) com dublês do Wi-Fi e do MQTT',
            'Parser dos comandos MQTT, incluindo valores inválidos',
          ],
        },
      ],
    },
    {
      title: 'Semanas 4 e 5: conectividade e atualização',
      steps: [
        {
          id: 'mqtt',
          title: 'Publique por MQTT com robustez',
          items: [
            'Tópicos com o nome da estação: estacao/<nome>/leituras, estacao/<nome>/estado, estacao/<nome>/comando',
            'Mensagem de "última vontade" marcando a estação como offline',
            'TLS com o certificado do broker e usuário e senha por dispositivo, fora do repositório',
          ],
          measure: {
            what: 'Tire o roteador da tomada por 5 minutos e ligue de novo',
            expected:
              'A estação reconecta sozinha e publica as leituras guardadas, sem perder nenhuma e sem reiniciar.',
          },
        },
        {
          id: 'ota',
          title: 'Atualização remota com volta automática',
          text: 'Use duas partições de aplicação. A versão nova só se marca como boa depois de conectar ao broker; se reiniciar antes disso, o bootloader volta para a anterior.',
          warning:
            'Teste a volta de propósito: grave uma versão que trava antes de conectar e confirme que a estação volta sozinha para a anterior. Sem esse teste, a atualização remota não está pronta.',
        },
      ],
    },
    {
      title: 'Semanas 6 a 8: prova e portfólio',
      steps: [
        {
          id: 'longa-duracao',
          title: 'Rode por 7 dias seguidos',
          text: 'Deixe a estação publicando por uma semana, com o computador gravando tudo o que chega no broker. Anote reinícios, causas e quedas de conexão.',
          measure: {
            what: 'Contagem de mensagens recebidas em 7 dias, com uma média por minuto',
            expected:
              'Cerca de 10.080 mensagens de leitura, sem buracos maiores que a queda de rede que você provocou.',
          },
        },
        {
          id: 'medicoes',
          title: 'Meça e documente',
          items: [
            'Uso de flash e de RAM (o relatório do build)',
            'Consumo médio e de pico, se tiver como medir',
            'Tempo da transação I2C e da publicação MQTT',
          ],
        },
        {
          id: 'readme',
          title: 'Feche o README',
          items: [
            'Foto ou vídeo curto, frase do projeto e selo do CI',
            'Diagrama das tarefas e das filas, e o esquema de ligação',
            'Decisões de projeto, limitações conhecidas e o relato de um defeito difícil que você encontrou',
            'Como compilar, gravar, rodar os testes e configurar o Wi-Fi e o broker',
          ],
          tip: 'Peça para alguém seguir o README do zero numa máquina limpa. Cada pergunta que a pessoa fizer é um trecho que falta.',
        },
      ],
    },
  ],
});
