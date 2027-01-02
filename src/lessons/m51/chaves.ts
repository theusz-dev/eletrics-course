/**
 * Lesson 51.4: where each secret of the door lock should live, and what a
 * leak costs. Each secret has a best place, acceptable places and wrong
 * ones. Pure, tested.
 */

export type Local = 'codigo' | 'flash' | 'flash-cripto' | 'efuse' | 'elemento-seguro' | 'hsm';
export type Nota = 'melhor' | 'aceitavel' | 'ruim';

export const LOCAIS: readonly { id: Local; nome: string; quemLe: string }[] = [
  {
    id: 'codigo',
    nome: 'No código-fonte',
    quemLe:
      'Quem tiver qualquer cópia do firmware: o repositório, o arquivo de atualização baixado da internet, a flash de qualquer aparelho.',
  },
  {
    id: 'flash',
    nome: 'Na flash, sem criptografia',
    quemLe: 'Quem ligar uma sonda na placa, ou dessoldar a memória e ler num gravador.',
  },
  {
    id: 'flash-cripto',
    nome: 'Na flash criptografada',
    quemLe:
      'Só o próprio chip, que decifra ao ler. Quem tirar a memória vê bytes sem sentido. O firmware que roda no chip lê normalmente.',
  },
  {
    id: 'efuse',
    nome: 'Em eFuses com leitura bloqueada',
    quemLe:
      'Só o bloco de criptografia do chip. Nem o seu firmware consegue ler depois que o bloqueio é gravado, e nada apaga.',
  },
  {
    id: 'elemento-seguro',
    nome: 'Num elemento seguro (chip à parte)',
    quemLe:
      'Ninguém. O chip faz a conta com a chave lá dentro e devolve só o resultado, e resiste a ataques físicos.',
  },
  {
    id: 'hsm',
    nome: 'Fora do aparelho, num HSM da empresa',
    quemLe:
      'Ninguém lê a chave; o servidor de assinatura só a usa, e registra cada uso. Nunca vai para o aparelho.',
  },
];

export interface Segredo {
  id: string;
  nome: string;
  para: string;
  melhor: Local;
  aceitavel: readonly Local[];
  /** Why the best place is the best. */
  porque: string;
  /** What happens if it leaks. */
  seVazar: string;
  /** How many devices a leak reaches. */
  alcance: 'um' | 'todos' | 'nenhum';
}

export const SEGREDOS: readonly Segredo[] = [
  {
    id: 'assinatura',
    nome: 'Chave privada que assina o firmware',
    para: 'Assinar cada versão nova antes de publicar',
    melhor: 'hsm',
    aceitavel: [],
    porque:
      'O aparelho só confere assinaturas, e para isso basta a chave pública. A privada nunca precisa sair da empresa.',
    seVazar:
      'Quem tiver a chave assina um firmware malicioso que todas as fechaduras aceitam como oficial. Só se resolve trocando a chave em todas, o que o boot seguro com eFuse muitas vezes nem permite.',
    alcance: 'todos',
  },
  {
    id: 'identidade',
    nome: 'Chave privada da identidade do aparelho na nuvem',
    para: 'Provar para o servidor, no TLS mútuo, que é esta fechadura',
    melhor: 'elemento-seguro',
    aceitavel: ['flash-cripto', 'efuse'],
    porque:
      'É única por aparelho e é usada a cada conexão. No elemento seguro, nem um ataque à placa extrai a chave; na flash criptografada, fica protegida enquanto o chip não for quebrado.',
    seVazar:
      'O atacante se passa por aquela fechadura para o servidor. Como a chave é única, o estrago fica num aparelho, e o servidor pode revogar o certificado dele.',
    alcance: 'um',
  },
  {
    id: 'chave-da-flash',
    nome: 'Chave que criptografa a flash',
    para: 'Cifrar e decifrar a flash, no próprio chip',
    melhor: 'efuse',
    aceitavel: [],
    porque:
      'O chip gera a chave sozinho no primeiro boot e grava nos eFuses com leitura bloqueada. Ninguém, nem a fábrica, conhece a chave.',
    seVazar:
      'Quem tirar a memória daquela placa consegue decifrá-la. Se a chave fosse a mesma em todas, uma placa aberta abriria a flash de todas.',
    alcance: 'um',
  },
  {
    id: 'wifi',
    nome: 'Senha do Wi-Fi da casa do cliente',
    para: 'O firmware entrar na rede a cada boot',
    melhor: 'flash-cripto',
    aceitavel: ['elemento-seguro'],
    porque:
      'O firmware precisa ler a senha para entregar ao Wi-Fi, então ela fica na área de configuração da flash, criptografada.',
    seVazar:
      'Quem pegar uma fechadura jogada fora entra na rede daquela casa. O dono precisa trocar a senha do roteador.',
    alcance: 'um',
  },
  {
    id: 'chave-publica',
    nome: 'Chave pública que confere o boot',
    para: 'A ROM e o bootloader conferirem as assinaturas',
    melhor: 'efuse',
    aceitavel: ['codigo'],
    porque:
      'Não é segredo, mas não pode ser trocada. Nos eFuses (o chip guarda o resumo dela), nada regrava. Dentro do bootloader assinado também serve, porque a ROM confere o bootloader.',
    seVazar:
      'Nada: todo mundo pode conhecer a chave pública. O perigo é alguém trocá-la pela dele, e é por isso que o lugar precisa ser imutável.',
    alcance: 'nenhum',
  },
];

export interface Avaliacao {
  nota: Nota;
  texto: string;
}

export function avaliar(s: Segredo, l: Local): Avaliacao {
  if (l === s.melhor) return { nota: 'melhor', texto: s.porque };
  if (s.aceitavel.includes(l))
    return { nota: 'aceitavel', texto: `Dá para usar. O melhor lugar, porém: ${s.porque}` };
  if (s.id === 'chave-publica') {
    const pub: Partial<Record<Local, string>> = {
      flash:
        'Ela não é segredo, mas na flash alguém regrava a chave com a dele e assina o próprio firmware.',
      'flash-cripto':
        'Cifrar não impede regravar. O que esta chave precisa é não poder ser trocada.',
      'elemento-seguro':
        'A ROM do chip não conversa com um chip externo no boot: ela precisa da chave dentro do próprio chip.',
    };
    const t = pub[l];
    if (t) return { nota: 'ruim', texto: t };
  }
  if (s.id === 'chave-da-flash' && l === 'flash-cripto')
    return {
      nota: 'ruim',
      texto:
        'A chave que cifra a flash dentro da própria flash é a chave de casa debaixo do tapete.',
    };
  const motivo: Record<Local, string> = {
    codigo:
      s.id === 'assinatura'
        ? 'Com a chave de assinatura no código, quem baixar o firmware pode assinar outro.'
        : 'Tudo o que está no código vai igual para todos os aparelhos e para a internet a cada atualização.',
    flash: 'Uma sonda na porta de depuração, ou a memória num gravador, lê tudo em minutos.',
    'flash-cripto':
      s.id === 'assinatura'
        ? 'A chave de assinatura não tem nada a fazer dentro do aparelho: ele só confere.'
        : 'Aqui o software consegue regravar ou ler o valor, e este segredo não deveria ser acessível assim.',
    efuse:
      s.id === 'assinatura'
        ? 'A chave de assinatura não tem nada a fazer dentro do aparelho: ele só confere.'
        : s.id === 'wifi' || s.id === 'identidade'
          ? 'eFuse é gravado uma vez na vida e tem poucos bytes. Um valor que muda, ou que é grande, não cabe ali.'
          : 'Não é o lugar para este segredo.',
    'elemento-seguro':
      s.id === 'assinatura'
        ? 'A chave de assinatura não tem nada a fazer dentro do aparelho: ele só confere.'
        : s.id === 'chave-publica'
          ? 'Funciona, mas é caro para algo que não é segredo; o que ela precisa é não ser trocada.'
          : 'A criptografia da flash é feita pelo próprio chip, que precisa da chave ali dentro, a cada leitura.',
    hsm: 'O aparelho precisa usar este valor sozinho, sem a empresa por perto.',
  };
  return { nota: 'ruim', texto: motivo[l] };
}
