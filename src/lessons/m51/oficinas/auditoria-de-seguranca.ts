/**
 * Lesson 51.9: audit the security of one of your own devices (the command
 * parser of M37 on your board, or any ESP32 or STM32 project), fix the worst
 * findings and publish the audit report as a portfolio project. Low voltage
 * only (USB power).
 */
import { defineWorkshop } from '../../../course/workshop/format';

export default defineWorkshop({
  id: 'auditoria-de-seguranca',
  title: 'Auditoria de segurança de um dispositivo seu',
  summary:
    'Escolha um projeto seu com microcontrolador, monte o modelo de ameaças, passe a lista de verificação da aula com evidências reais, corrija os problemas mais graves e publique o relatório de auditoria como projeto de portfólio.',
  safety: 'baixa-tensao',
  duration: '6 a 10 horas, em três sessões',
  tools: [
    'Computador com as ferramentas da sua placa: esptool.py e espefuse.py (ESP32) ou STM32CubeProgrammer e OpenOCD (STM32)',
    'Uma sonda de depuração (ST-Link, J-Link ou a que vem na placa de estudo), para placas STM32',
    'Um adaptador USB-serial de 3,3 V, se a placa não tiver serial pelo USB',
    'O comando strings (Linux, macOS ou WSL) e um editor de código',
    'Git e uma conta no GitHub',
  ],
  materials: [
    'A placa do projeto que você vai auditar, com o firmware atual gravado',
    'Uma segunda placa igual, só para testar proteções permanentes',
    'Cabo USB de dados',
  ],
  sections: [
    {
      title: 'Preparar',
      steps: [
        {
          id: 'alvo',
          title: 'Escolha o alvo e o limite',
          text: [
            'Audite só o que é seu: o parser de comandos do M37 na sua placa, o sensor do M43 ou outro projeto próprio. Aparelho de terceiros, só com autorização por escrito do dono.',
            'Anote a versão exata do firmware, a placa e o que ela faz. Isso vai no topo do relatório.',
          ],
        },
        {
          id: 'ameacas',
          title: 'Faça o modelo de ameaças em uma página',
          items: [
            'Ativos: o que você perderia (o controle da saída, a senha do Wi-Fi, o próprio firmware)',
            'Superfícies: serial, rede, rádio, porta de depuração, memórias externas, atualização',
            'Atacantes: remoto, na mesma rede, com a placa na mão',
            'Para cada ameaça: probabilidade e impacto de 1 a 3, e o risco',
          ],
          tip: 'Uma tabela simples no README resolve. O importante é escrever antes de começar a testar.',
        },
      ],
    },
    {
      title: 'Auditar',
      steps: [
        {
          id: 'depuracao',
          title: 'Tente ler a flash pela porta de depuração',
          text: 'Com a sonda ou pelo bootloader da ROM, tente copiar a flash inteira para um arquivo. Guarde o comando e a saída: são a evidência.',
          measure: {
            what: 'STM32: STM32_Programmer_CLI -c port=SWD -u 0x08000000 0x10000 flash.bin. ESP32: esptool.py read_flash 0 0x400000 flash.bin',
            expected:
              'Numa placa sem proteção, o arquivo sai completo. Isso é um achado, não um erro seu.',
          },
        },
        {
          id: 'protecoes',
          title: 'Leia o estado das proteções',
          text: 'Leia os option bytes (STM32) ou o resumo dos eFuses (ESP32). Só ler não muda nada no chip.',
          measure: {
            what: 'STM32: STM32_Programmer_CLI -c port=SWD -ob displ. ESP32: espefuse.py summary',
            expected:
              'O nível de proteção de leitura (RDP), e no ESP32 se o boot seguro e a criptografia da flash estão ligados.',
          },
        },
        {
          id: 'segredos',
          title: 'Procure segredos no binário',
          text: 'Rode strings no .bin que você grava ou publica e procure senhas, chaves, tokens e endereços internos.',
          measure: {
            what: 'strings firmware.bin | grep -iE "senha|pass|key|token|secret"',
            expected:
              'Nada que seja segredo. Qualquer linha que apareça é um achado de gravidade alta.',
          },
        },
        {
          id: 'serial',
          title: 'Teste a serial e o parser',
          items: [
            'Liste os comandos que o firmware aceita e procure os que não estão documentados',
            'Mande linhas longas, bytes que não são texto e números fora da faixa',
            'No computador, rode o parser com -fsanitize=address,undefined e um laço que manda 100.000 linhas aleatórias',
          ],
          warning:
            'Se a placa reiniciar ou o sanitizador acusar algo, anote a entrada exata que causou. Ela vira um teste automático.',
        },
        {
          id: 'codigo',
          title: 'Revise o código com a lista da aula',
          items: [
            'Procure strcpy, strcat, sprintf, gets, atoi e memcpy com tamanho vindo de fora',
            'Procure comparações de segredos com memcmp, strcmp ou laços que saem no primeiro erro',
            'Confira se a atualização confere assinatura e versão, e não só um CRC',
            'Confira de onde vêm os números aleatórios',
            'Confira as opções de compilação: -Wall -Wextra -Werror e -fstack-protector-strong',
          ],
        },
      ],
    },
    {
      title: 'Corrigir',
      steps: [
        {
          id: 'priorizar',
          title: 'Ordene os achados por risco',
          text: 'Dê a cada achado uma gravidade (alta, média ou baixa), pela facilidade de explorar e pelo estrago. Corrija pelo menos os três mais graves.',
        },
        {
          id: 'consertar',
          title: 'Corrija e prove',
          text: 'Para cada correção, acrescente um teste que falhava antes e passa depois, e repita a evidência do achado mostrando que ele fechou.',
        },
        {
          id: 'travar',
          title: 'Teste as proteções permanentes na placa extra',
          warning:
            'Nível 2 de proteção, eFuses de boot seguro e de criptografia da flash são gravados uma vez e não voltam. Um erro deixa a placa sem poder ser regravada. Faça só na placa extra, seguindo passo a passo a documentação do fabricante.',
          text: 'Na placa extra, grave o nível 1 de proteção de leitura (STM32) ou ligue o boot seguro e a criptografia da flash no modo de desenvolvimento (ESP32). Repita o passo de ler a flash e anote o que mudou.',
        },
      ],
    },
    {
      title: 'Portfólio',
      steps: [
        {
          id: 'relatorio',
          title: 'Escreva o relatório de auditoria',
          items: [
            'Alvo, versão, data e limite da auditoria',
            'O modelo de ameaças em tabela',
            'Cada achado: título, gravidade, evidência (comando e saída), correção e o teste que prova',
            'O que ficou aberto e por quê (risco aceito)',
          ],
          tip: 'Não publique chaves, senhas nem o binário com segredos. Troque qualquer segredo que tenha aparecido na auditoria antes de publicar.',
        },
        {
          id: 'publicar',
          title: 'Publique junto com o projeto',
          text: 'Ponha o relatório em docs/seguranca.md no repositório do projeto e um link no README. Quem contrata para firmware de produto conectado valoriza muito ver que você sabe procurar e fechar falhas.',
        },
      ],
    },
  ],
});
