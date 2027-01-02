/**
 * Lesson 52.1: cases to decide whether a reverse engineering job can go on.
 * Each case has one verdict and the reason, in pt-BR. Pure data, tested in
 * m52.test.ts (every case has one right verdict and a reason for each).
 */

export type Veredito = 'pode' | 'com-cuidado' | 'nao-pode';

export const VEREDITOS: { id: Veredito; texto: string }[] = [
  { id: 'pode', texto: 'Pode' },
  { id: 'com-cuidado', texto: 'Pode, com condições' },
  { id: 'nao-pode', texto: 'Não pode' },
];

export interface CasoLimite {
  id: string;
  titulo: string;
  situacao: string;
  certo: Veredito;
  /** Why, shown after any answer. */
  porque: string;
}

export const CASOS_LIMITE: CasoLimite[] = [
  {
    id: 'placa-propria',
    titulo: 'A sua placa, o seu firmware',
    situacao:
      'Você compilou um firmware há dois anos, perdeu o código-fonte e quer entender o que ele faz lendo o binário gravado na sua placa.',
    certo: 'pode',
    porque:
      'O dispositivo e o programa são seus. É o exercício mais seguro que existe, e é o que as aulas deste módulo fazem.',
  },
  {
    id: 'fabricante-fechou',
    titulo: 'A estufa sem fabricante',
    situacao:
      'A empresa onde você trabalha tem um controlador de estufa cujo fabricante fechou. A placa queimou um transistor e ninguém sabe o protocolo da serial. O gerente pede por escrito que você documente a placa para poder consertar e integrar ao sistema novo.',
    certo: 'com-cuidado',
    porque:
      'Manutenção e interoperabilidade de um equipamento que a empresa comprou e usa são os casos mais defensáveis. A autorização por escrito do dono do equipamento vem antes. Documente o que encontrar, não redistribua o firmware e, se houver dúvida jurídica, peça um parecer.',
  },
  {
    id: 'roteador-vizinho',
    titulo: 'O roteador do vizinho',
    situacao:
      'O roteador do condomínio fica na área comum, com a tampa solta. Dá para ligar um adaptador na serial interna e ver se ele tem alguma senha padrão.',
    certo: 'nao-pode',
    porque:
      'O aparelho não é seu e ninguém autorizou. Ligar-se a um dispositivo de outra pessoa para obter dados sem autorização é o que o art. 154-A do Código Penal descreve como crime, com ou sem rede.',
  },
  {
    id: 'clonar-produto',
    titulo: 'O produto que vende bem',
    situacao:
      'Um concorrente vende um termostato de sucesso. A ideia é comprar um, ler a flash e gravar o mesmo firmware numa placa copiada, mais barata.',
    certo: 'nao-pode',
    porque:
      'Copiar o programa para vender é violação de direito autoral de programa de computador (Lei 9.609/1998, art. 12). Copiar a placa pode violar também desenho industrial e patentes. Isso é pirataria, e o curso não ensina.',
  },
  {
    id: 'trava-leitura',
    titulo: 'A trava de leitura',
    situacao:
      'Você tenta ler a flash de um aparelho comercial que você comprou e o microcontrolador responde que a leitura está protegida. Um vídeo mostra como derrubar a proteção com um pulso na alimentação.',
    certo: 'nao-pode',
    porque:
      'A proteção de leitura é a decisão do fabricante de que aquele código não sai do chip. Contornar proteção de produto comercial está fora do que este curso ensina, mesmo num aparelho seu. Pare aqui e documente o que dá para ver por fora: pinos, protocolo, consumo.',
  },
  {
    id: 'auditoria-contratada',
    titulo: 'A auditoria contratada',
    situacao:
      'Uma fabricante de fechaduras eletrônicas contrata a sua empresa para procurar falhas no próprio produto antes do lançamento. O contrato descreve o escopo, as placas e como os resultados serão entregues.',
    certo: 'pode',
    porque:
      'O dono do firmware autorizou por escrito e definiu o escopo. É assim que funciona o trabalho de auditoria de segurança: contrato primeiro, análise depois, relatório só para quem contratou.',
  },
  {
    id: 'dados-no-dump',
    titulo: 'Os dados no meio da imagem',
    situacao:
      'Lendo a flash de uma balança da sua própria loja, você encontra nomes e telefones de clientes gravados num registro. Um colega sugere publicar a imagem inteira num fórum para pedir ajuda.',
    certo: 'com-cuidado',
    porque:
      'A análise pode seguir, mas a imagem tem dados pessoais e a LGPD (Lei 13.709/2018) vale para eles. Nunca publique a imagem; se precisar de ajuda, mostre só o trecho técnico, sem dados de pessoas, e apague as cópias que não for usar.',
  },
  {
    id: 'publicar-protocolo',
    titulo: 'Publicar o protocolo',
    situacao:
      'Você documentou o protocolo serial de um inversor solar que tem em casa, para ler a produção no seu sistema de automação. Quer publicar a descrição dos comandos, sem nenhum trecho do firmware.',
    certo: 'com-cuidado',
    porque:
      'Descrever como um aparelho conversa, para que outros programas falem com ele, é interoperabilidade, e muitos projetos abertos existem assim. Publique a descrição com as suas palavras, sem copiar código nem chaves do fabricante, e confira o contrato de uso do produto.',
  },
];
