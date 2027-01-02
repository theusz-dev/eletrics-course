/**
 * Lesson 37.11: build the serial command parser on a real board, test it on
 * the computer first, and publish it as a portfolio project. Low voltage only
 * (USB power and LEDs).
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'parser-de-comandos',
  title: 'Parser de comandos pela serial, do computador à placa',
  summary:
    'Escreva em C um parser que recebe comandos como LIGA 2 e PWM 1 75 pela serial, teste tudo no computador com avisos e sanitizadores, leve para uma placa com buffer circular na interrupção e publique como projeto de portfólio.',
  safety: 'baixa-tensao',
  duration: '4 a 8 horas, em duas ou três sessões',
  tools: [
    'Computador com GCC (Linux, macOS ou WSL no Windows) e um editor de código',
    'Git e uma conta no GitHub (gratuita)',
    'A ferramenta de desenvolvimento gratuita da sua placa (STM32CubeIDE, ESP-IDF, PlatformIO ou a IDE do Arduino)',
    'Um terminal serial (o monitor da IDE, PuTTY, minicom ou o do VS Code)',
    'Multímetro, se quiser medir os LEDs',
  ],
  materials: [
    'Uma placa com serial pelo USB: placa de estudo com STM32 (Nucleo ou Black Pill), ESP32 DevKit ou um Arduino Uno',
    'Cabo USB de dados',
    '4 LEDs e 4 resistores de 330 Ω, protoboard e jumpers (opcional, para ver os canais)',
  ],
  sections: [
    {
      title: 'No computador',
      steps: [
        {
          id: 'repositorio',
          title: 'Crie o repositório',
          text: 'Um repositório novo no GitHub com uma estrutura que recrutadores reconhecem. O parser não depende de placa nenhuma; só o arquivo da placa muda.',
          items: [
            'src/parser.h e src/parser.c: o parser, sem nenhuma linha específica de hardware',
            'test/test_parser.c: os testes que rodam no computador',
            'placas/: uma pasta por placa (por exemplo placas/stm32 e placas/esp32) com o main e a serial',
            'Makefile com os alvos test e clean',
            'README.md e um arquivo LICENSE (MIT é comum para portfólio)',
          ],
          tip: 'Faça commits pequenos e com mensagens claras desde o primeiro dia. O histórico também é avaliado.',
        },
        {
          id: 'parser',
          title: 'Escreva o parser',
          text: [
            'Use a implementação de referência da aula como ponto de partida e entenda cada linha antes de copiar.',
            'Receba um byte por vez com parser_receber_byte(), monte a linha até o \\n, ignore o \\r e descarte linhas com mais de 32 caracteres.',
          ],
        },
        {
          id: 'testes',
          title: 'Teste no computador',
          text: 'Escreva pelo menos um teste para cada linha do protocolo e um para cada um dos sete defeitos da aula. Compile com todos os avisos e os sanitizadores.',
          measure: {
            what: 'gcc -Wall -Wextra -Werror -fsanitize=undefined,address src/parser.c test/test_parser.c -o teste && ./teste',
            expected:
              'Nenhum aviso, nenhuma mensagem "runtime error" e a linha "todos os testes passaram".',
          },
        },
      ],
    },
    {
      title: 'Na placa',
      steps: [
        {
          id: 'serial',
          title: 'Receba pela interrupção',
          text: 'Configure a serial a 115.200 bit/s com interrupção de recepção. Na interrupção, só coloque o byte no buffer circular da aula 37.8, com 64 posições.',
          tip: 'No Arduino, a biblioteca Serial já faz isso por você: use Serial.read() no loop(). No ESP-IDF, o driver da UART também tem fila própria.',
        },
        {
          id: 'laco',
          title: 'Ligue o parser ao laço principal',
          text: 'No laço principal, enquanto a fila tiver bytes, passe cada um para parser_receber_byte(). A função de saída do parser escreve na serial.',
        },
        {
          id: 'leds',
          title: 'Ligue os canais a LEDs',
          items: [
            'Cada canal num pino livre da placa, com um LED e um resistor de 330 Ω para o GND',
            'LIGA e DESLIGA mudam o pino; PWM usa o PWM por hardware do pino, se ele tiver',
            'Em placas de 3,3 V, não ligue nada de 5 V nos pinos',
          ],
          measure: {
            what: 'Tensão no pino do canal 1 com LIGA 1 e com DESLIGA 1',
            expected: 'Perto de 3,3 V (ou 5 V no Arduino Uno) ligado e perto de 0 V desligado.',
          },
        },
        {
          id: 'robustez',
          title: 'Tente quebrar',
          items: [
            'Mande linhas com \\n e com \\r\\n (mude o final de linha no terminal)',
            'Cole um texto de 1.000 caracteres de uma vez: a placa não pode reiniciar',
            'Mande lixo, números negativos, PWM 1 300, dois espaços e comandos em minúsculas',
            'Mande comandos sem parar por um minuto e confira o contador de bytes perdidos',
          ],
          warning:
            'Se a placa reiniciar com uma linha longa, há um estouro de buffer. Não siga adiante até achar.',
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
            'Uma frase sobre o que o projeto faz e uma foto ou vídeo curto da placa respondendo',
            'O protocolo: cada comando, os argumentos, as respostas e os erros',
            'Como compilar e rodar os testes, com os comandos exatos',
            'Decisões de projeto: por que buffer circular de 64 posições, por que strtoul, por que nada de malloc',
            'Limitações conhecidas e próximos passos',
          ],
        },
        {
          id: 'ci',
          title: 'Rode os testes a cada commit',
          text: 'Configure um fluxo gratuito de integração contínua (GitHub Actions, por exemplo) que compila com -Werror e roda os testes a cada push. O selo de "testes passando" no README mostra cuidado. O M45 detalha esse passo.',
        },
      ],
    },
  ],
});
