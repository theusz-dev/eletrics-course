/**
 * Lesson 42.9: port the module 40 data logger to FreeRTOS with five tasks,
 * queues and mutexes, instrument it (stack watermarks, queue drops, trace),
 * break it on purpose and publish it as a portfolio project. Low voltage only.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'registrador-quatro-tarefas',
  title: 'Registrador de dados em FreeRTOS: cinco tarefas, filas, mutex e diagnóstico',
  summary:
    'Leve o registrador de dados do módulo 40 para o FreeRTOS: sensor, filtro, gravação, tela e comunicação em tarefas separadas, ligadas por filas, com o SPI protegido por mutex. Meça a folga de cada pilha, os descartes de cada fila e o pior tempo de resposta, provoque os cinco defeitos da aula de propósito e publique o projeto com a linha do tempo real.',
  safety: 'baixa-tensao',
  duration: '12 a 18 horas, em cinco ou seis sessões',
  tools: [
    'Computador com a ferramenta gratuita do fabricante da placa, o depurador da placa e o FreeRTOS (o kernel é livre, licença MIT)',
    'Analisador lógico de 8 canais e o PulseView, gratuito',
    'Um rastreador de tarefas do FreeRTOS, se quiser (há opções gratuitas); os pinos de depuração no analisador lógico substituem bem',
    'Git e uma conta no GitHub',
  ],
  materials: [
    'A placa e a montagem da oficina do módulo 40 (sensor I2C e memória flash SPI)',
    'Um display pequeno SPI ou I2C (OLED monocromático de 128 × 64 basta), no mesmo barramento SPI da flash se possível, para haver disputa',
    'Um botão com resistor de 10 kΩ, para a tarefa da tela',
    'Um adaptador USB-serial, ou a serial do próprio depurador, para a tarefa de comunicação',
  ],
  sections: [
    {
      title: 'O projeto das tarefas',
      steps: [
        {
          id: 'tabela-de-tarefas',
          title: 'Escreva a tabela de tarefas antes do código',
          text: 'Para cada uma das cinco tarefas (Sensor, Filtro, Gravação, Tela, Comunicação), anote: o que faz, o período ou o evento que a acorda, o prazo, o pior tempo estimado, a prioridade pela taxa monotônica, a pilha estimada e com quem conversa. Desenhe as filas e os mutex entre elas. É o primeiro documento do README.',
          items: [
            'Sensor: periódico, lê uma rajada de 4 amostras e manda para a fila de medidas',
            'Filtro: acorda pela fila de medidas, faz a média e manda para a fila de gravação',
            'Gravação: acorda pela fila de gravação, grava na flash com o mutex do SPI',
            'Tela: periódica, mais o botão por notificação; usa o SPI se o display estiver nele',
            'Comunicação: periódica e lenta, lê da flash e manda pela serial',
          ],
          tip: 'Se não souber o pior tempo de uma tarefa, deixe em branco: você vai medir na seção 3.',
        },
        {
          id: 'utilizacao',
          title: 'Calcule a utilização',
          text: 'Some C ÷ T das tarefas periódicas e compare com o limite da taxa monotônica para o número de tarefas. Anote a margem. Se passar do limite, confira se os períodos são harmônicos antes de se preocupar.',
          measure: {
            what: 'A utilização estimada',
            expected: 'Abaixo de 70 % com folga; um registrador de dados não deve passar disso',
            how: 'Uma planilha ou uma tabela no README, com as fórmulas',
          },
        },
      ],
    },
    {
      title: 'Portar para o FreeRTOS',
      steps: [
        {
          id: 'kernel',
          title: 'Coloque o kernel no projeto',
          text: 'Adicione o FreeRTOS com a porta do seu núcleo (ARM_CM4F, ARM_CM33 e assim por diante) e heap_4, ou alocação estática. Configure o FreeRTOSConfig.h: tique de 1 ms, configASSERT ligado, configCHECK_FOR_STACK_OVERFLOW em 2, configUSE_MUTEXES em 1 e configMAX_SYSCALL_INTERRUPT_PRIORITY coerente com o NVIC. Crie uma tarefa que só pisca o LED e confirme que funciona.',
          measure: {
            what: 'O período do LED',
            expected: 'Exatamente o pedido no vTaskDelayUntil, sem escorregar ao longo de minutos',
            how: 'Analisador lógico no pino do LED, medindo o período em 100 ciclos',
          },
          warning:
            'Se a ferramenta do fabricante gerou o SysTick para a própria biblioteca, o FreeRTOS precisa de outro timer para ela, ou de um SysTick só dele. Dois donos do SysTick dão atrasos estranhos.',
        },
        {
          id: 'tarefas-e-filas',
          title: 'Crie as tarefas, as filas e o mutex',
          text: 'Transforme cada parte do laço do módulo 40 numa tarefa. Ligue o Sensor ao Filtro e o Filtro à Gravação por filas, com o tamanho calculado pela maior rajada. Esconda o mutex do SPI dentro dos drivers da flash e do display, com tempo limite. Toda espera tem tempo limite e todo envio tem o retorno conferido, com um contador de descartes por fila.',
          tip: 'Crie tudo antes de vTaskStartScheduler. Um configASSERT em cada handle criado pega falta de heap na primeira execução.',
        },
        {
          id: 'interrupcoes',
          title: 'Ligue o botão e a serial por interrupção',
          text: 'A interrupção do botão chama vTaskNotifyGiveFromISR para a Tela; a recepção da serial manda os bytes por um stream buffer para a Comunicação. As duas terminam com portYIELD_FROM_ISR e têm prioridade NVIC abaixo da linha do FreeRTOS.',
          measure: {
            what: 'A latência do botão',
            expected:
              'Alguns microssegundos até a tarefa da Tela rodar, se ela tiver prioridade para isso',
            how: 'Um pino de depuração sobe na interrupção e outro na tarefa; meça a distância no analisador',
          },
        },
      ],
    },
    {
      title: 'Medir e instrumentar',
      steps: [
        {
          id: 'pinos-de-tarefa',
          title: 'Veja a linha do tempo real',
          text: 'Use traceTASK_SWITCHED_IN e traceTASK_SWITCHED_OUT para acender um pino por tarefa enquanto ela roda (ou use o rastreador). Capture um segundo no analisador lógico e compare com a tabela da seção 1. Anote o pior tempo de cada tarefa em mil ativações.',
          measure: {
            what: 'Pior tempo de cada tarefa',
            expected:
              'Perto do estimado; se algum passar de duas vezes, descubra por quê antes de seguir',
            how: 'Largura máxima de cada canal no PulseView, ou estatísticas do rastreador',
          },
        },
        {
          id: 'diagnostico',
          title: 'Crie o comando de diagnóstico',
          text: 'Um comando no console serial imprime, por tarefa, a marca d’água da pilha (uxTaskGetStackHighWaterMark); por fila, o maior nível e os descartes; o mínimo de heap livre (xPortGetMinimumEverFreeHeapSize); o pior tempo de espera pelo mutex do SPI; e as falhas registradas na RAM .noinit.',
          measure: {
            what: 'A folga de cada pilha depois de uma hora com todos os caminhos exercitados',
            expected: 'Pelo menos 25 % da pilha livre em todas as tarefas',
            how: 'O próprio comando, depois de provocar erro de sensor, flash cheia, botão e serial desconectada',
          },
        },
        {
          id: 'supervisor',
          title: 'Ponha um supervisor no watchdog',
          text: 'Cada tarefa marca um bit num event group uma vez por volta. Um supervisor só alimenta o watchdog independente se todos os bits vieram em 2 s, e registra qual faltou.',
          measure: {
            what: 'A reação a uma tarefa travada',
            expected: 'Reinício em até alguns segundos, com o nome da tarefa no registro de falhas',
            how: 'Trave uma tarefa de propósito com um laço infinito acionado por um comando de teste',
          },
        },
      ],
    },
    {
      title: 'Quebrar de propósito',
      steps: [
        {
          id: 'cinco-defeitos',
          title: 'Provoque os cinco defeitos da aula',
          text: 'Um de cada vez, com uma opção de compilação para cada: Gravação com prioridade no topo; fila de gravação com 1 posição; mutex do SPI trocado por semáforo binário; Tela consultando o botão sem bloquear; Comunicação pegando os mutex na ordem inversa. Para cada um, capture a linha do tempo e o diagnóstico, e anote o sintoma que um usuário veria.',
          tip: 'Esta é a parte que mais impressiona numa entrevista: mostrar que você sabe produzir, reconhecer e corrigir cada defeito.',
        },
      ],
    },
    {
      title: 'Publicar',
      steps: [
        {
          id: 'readme',
          title: 'Monte o repositório',
          text: 'Publique o código com a tabela de tarefas, o diagrama de filas e mutex, a utilização calculada e medida, as capturas da linha do tempo, a saída do diagnóstico e uma seção "cinco defeitos" com antes e depois de cada um. Inclua o FreeRTOSConfig.h comentado.',
          items: [
            'README com foto da montagem e o diagrama das tarefas',
            'Capturas do analisador lógico com os pinos de tarefa',
            'Tabela: tarefa, prioridade, período, pior tempo, pilha reservada, pilha usada',
            'Um parágrafo por defeito: sintoma, como se vê na linha do tempo, correção',
          ],
        },
      ],
    },
  ],
});
