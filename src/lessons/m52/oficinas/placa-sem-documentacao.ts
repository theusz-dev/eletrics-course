/**
 * Lesson 52.8: document a board without documentation, on the student's own
 * hardware: a "mystery" firmware built by a friend (or by the student, from a
 * script that hides the choices) on a cheap board, or an old device the
 * student owns. Reading only, low voltage only.
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'placa-sem-documentacao',
  title: 'Documentar uma placa sem documentação',
  summary:
    'Pegue uma placa sua com um firmware que você não conhece, descubra o hardware, ache a serial e a SWD, leia a memória, analise o binário no Ghidra, documente o protocolo e publique o relatório como projeto de portfólio.',
  safety: 'baixa-tensao',
  duration: '6 a 10 horas, em três ou quatro sessões',
  tools: [
    'Multímetro com continuidade',
    'Analisador lógico USB de 8 canais e 24 MHz, com o PulseView (gratuito)',
    'Adaptador USB-serial de 3,3 V',
    'Sonda de depuração SWD (ST-Link, um clone, ou outra placa com firmware CMSIS-DAP) e o OpenOCD',
    'Ghidra (gratuito; precisa de Java)',
    'Lupa ou o celular em modo macro, e boa luz',
    'Opcional: clipe SOIC-8 e gravador SPI de 3,3 V com o flashrom',
  ],
  materials: [
    'Uma placa com STM32 (Black Pill ou Blue Pill) ou outra placa barata com SWD, que seja sua',
    'Um firmware que você não conhece: peça a um colega para compilar o parser da oficina 37.11 com outros comandos, outros limites e outro baud rate, e gravar na sua placa sem mostrar o código',
    'Alternativa: um aparelho antigo e seu, fora de uso, só de baixa tensão (nada ligado na tomada durante a análise)',
    'Fios jumper e, se precisar, uma barra de pinos para soldar nos furos da serial',
  ],
  sections: [
    {
      title: 'Antes de começar',
      steps: [
        {
          id: 'combinado',
          title: 'Escreva o combinado',
          text: 'Mesmo sendo a sua placa, escreva no topo do caderno de laboratório: de quem é o aparelho, de quem é o firmware, o que você vai fazer e o que não vai. Se o firmware for de um colega, peça que ele escreva que autoriza a análise e a publicação do relatório.',
          warning:
            'Se usar um aparelho comercial e a flash estiver protegida contra leitura, a análise do firmware termina ali. Documente o que dá para ver por fora e não tente contornar a proteção.',
        },
        {
          id: 'caderno',
          title: 'Abra o caderno de laboratório',
          text: 'Um arquivo de texto no repositório, com data e hora de cada medida e de cada hipótese. É dele que sai o relatório.',
          tip: 'Escreva o que você fez, o que esperava e o que aconteceu, mesmo quando der errado. Isso é o que recrutadores querem ver.',
        },
      ],
    },
    {
      title: 'Hardware',
      steps: [
        {
          id: 'fotos',
          title: 'Fotografe os dois lados',
          text: 'Fotos de frente, com régua ao lado, e cada chip de perto com luz inclinada. Anote tudo o que está na serigrafia.',
        },
        {
          id: 'chips',
          title: 'Identifique os chips',
          items: [
            'Para cada chip: referência na placa, encapsulamento, marcação e o que a folha de dados diz',
            'Siga terra e alimentação com o multímetro, placa desligada',
            'Desenhe o diagrama de blocos e comece a tabela de pinos do microcontrolador',
          ],
        },
        {
          id: 'serial',
          title: 'Ache a serial e meça o baud rate',
          text: 'Use o método da aula 52.3: continuidades com a placa desligada, tensão no boot e o analisador lógico no pad que dança.',
          measure: {
            what: 'Menor pulso no TX, no PulseView, logo depois de ligar a placa',
            expected:
              'Um valor perto de 104, 52, 17,4, 8,7 ou 4,3 µs, que dá 9.600, 19.200, 57.600, 115.200 ou 230.400 bit/s.',
          },
          warning: 'Adaptador em 3,3 V, três fios (GND, TX e RX cruzados) e sem ligar o VCC.',
        },
        {
          id: 'swd',
          title: 'Confirme a SWD',
          text: 'Ligue a sonda em SWDIO, SWCLK, GND e na referência de 3,3 V. Rode o OpenOCD com o arquivo do seu chip e anote o que ele identifica.',
          measure: {
            what: 'openocd -f interface/stlink.cfg -f target/stm32f4x.cfg (troque o target pelo do seu chip)',
            expected:
              'O OpenOCD detecta o núcleo (por exemplo, Cortex-M4) e fica esperando comandos.',
          },
        },
      ],
    },
    {
      title: 'Firmware',
      steps: [
        {
          id: 'ler',
          title: 'Leia a flash duas vezes',
          text: 'Com o dump_image do OpenOCD, leia a flash interna para dois arquivos e compare os hashes. Se houver flash SPI externa, leia também com o clipe e o flashrom, com o microcontrolador em reset.',
          measure: {
            what: 'sha256sum leitura1.bin leitura2.bin',
            expected:
              'Os dois hashes iguais. Se forem diferentes, ajuste as ligações e leia de novo.',
          },
        },
        {
          id: 'ghidra',
          title: 'Carregue no Ghidra',
          items: [
            'Raw Binary, ARM:LE:32:Cortex, base 0x08000000 (confira pela tabela de vetores)',
            'Acrescente a RAM e a região dos periféricos, marcada como volátil',
            'Ache o reset, o main e a interrupção da serial pela tabela de vetores',
            'Dê nome à função que configura a serial e confira o BRR com o baud medido',
          ],
        },
        {
          id: 'protocolo',
          title: 'Reconstrua o protocolo',
          items: [
            'Liste as strings e siga as referências até as funções',
            'Ache a tabela de comandos e aplique uma struct',
            'Teste cada hipótese no terminal, um limite de cada vez, indo bem além do limite',
          ],
          tip: 'Quando terminar, peça ao colega o código-fonte e compare com o que você documentou. Cada diferença é uma lição.',
        },
      ],
    },
    {
      title: 'Relatório e portfólio',
      steps: [
        {
          id: 'relatorio',
          title: 'Escreva o relatório',
          items: [
            'Objetivo, autorização e o que ficou fora do escopo',
            'Hardware: fotos, tabela de chips, diagrama de blocos, tabela de pinos',
            'Portas: mapa da serial e da SWD, níveis, velocidade',
            'Memória: o que há em cada região da flash',
            'Protocolo: a especificação completa, com como cada item foi verificado',
            'Achados: defeitos, riscos e recomendações (por exemplo, a serial de fábrica aberta)',
          ],
        },
        {
          id: 'publicar',
          title: 'Publique sem expor ninguém',
          text: 'Publique o relatório e o caderno no GitHub. Não publique a imagem da flash de um aparelho comercial, nem dados de pessoas. Com o firmware do colega, só publique o binário se ele autorizar.',
        },
      ],
    },
  ],
});
