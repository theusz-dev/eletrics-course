/**
 * Lesson 35.6: the steps that build a CMOS inverter (an N-channel and a
 * P-channel transistor side by side), simplified from a planar process of the
 * 2000s. The widget draws the cross-section after each step; the 3D
 * transistor (`mos-transistor`, prop `stage`) follows the same order.
 */

export interface ProcessStep {
  id: string;
  title: string;
  text: string;
  /** New mask used in this step (they add up). */
  mask?: string;
  /** Stage of the 3D transistor that matches this step. */
  stage3d: number;
}

export const STEPS: ProcessStep[] = [
  {
    id: 'wafer',
    title: 'Wafer tipo P',
    text: 'Começa com um wafer polido de silício levemente dopado com boro. Tudo o que vem a seguir acontece nos primeiros micrômetros da superfície.',
    stage3d: 0,
  },
  {
    id: 'isolamento',
    title: 'Isolamento por valas',
    text: 'Uma máscara marca onde ficarão os transistores. O resto da superfície é gravado em valas rasas, que são enchidas de óxido e aplainadas por polimento. As valas isolam um transistor do vizinho.',
    mask: 'Áreas ativas',
    stage3d: 1,
  },
  {
    id: 'poco',
    title: 'Poço N para o canal P',
    text: 'O resist cobre o lado do transistor N e fósforo é implantado no outro lado. Ali o silício vira tipo N: é o poço onde vai morar o transistor de canal P.',
    mask: 'Poço N',
    stage3d: 1,
  },
  {
    id: 'oxido',
    title: 'Óxido de porta',
    text: 'O wafer vai ao forno e cresce uma camada finíssima de óxido sobre as áreas ativas. Nos processos antigos, poucos nanômetros de SiO₂; hoje, um isolante de constante dielétrica alta, depositado átomo por átomo.',
    stage3d: 2,
  },
  {
    id: 'porta',
    title: 'Portas de polissilício',
    text: 'Deposita-se silício policristalino sobre tudo, a máscara mais crítica desenha as portas e a gravação por plasma remove o resto. A largura da porta é o comprimento do canal.',
    mask: 'Porta',
    stage3d: 3,
  },
  {
    id: 'n-mais',
    title: 'Fonte e dreno N+',
    text: 'Com o lado P coberto, arsênio é implantado em dose alta. A própria porta faz de máscara: fonte e dreno ficam exatamente dos dois lados dela. É o alinhamento automático que tornou possível encolher os transistores.',
    mask: 'Implante N+',
    stage3d: 4,
  },
  {
    id: 'p-mais',
    title: 'Fonte e dreno P+',
    text: 'Agora o lado N fica coberto e o boro entra no poço, dos dois lados da outra porta. Um recozimento rápido, de cerca de 1.000 °C por um ou dois segundos, põe os átomos dopantes no lugar certo do cristal.',
    mask: 'Implante P+',
    stage3d: 4,
  },
  {
    id: 'siliceto',
    title: 'Siliceto',
    text: 'Uma camada de metal reage com o silício exposto (fontes, drenos e portas) e forma um siliceto, que conduz muito melhor. O metal que não reagiu é lavado.',
    stage3d: 4,
  },
  {
    id: 'contatos',
    title: 'Isolante e contatos',
    text: 'Uma camada grossa de óxido cobre tudo e é polida até ficar plana. Furos abertos com outra máscara são enchidos com tungstênio: os contatos que vão do metal até o silício.',
    mask: 'Contatos',
    stage3d: 5,
  },
  {
    id: 'metal',
    title: 'Metal 1',
    text: 'A primeira camada de fios de cobre liga os contatos: alimentação na fonte do canal P, terra na fonte do canal N, as duas portas na entrada e os dois drenos na saída. O inversor está pronto. Acima dele vêm mais uma dezena de camadas de fios.',
    mask: 'Metal 1',
    stage3d: 6,
  },
];

/** Masks used up to (and including) step `index`. */
export const masksUntil = (index: number) =>
  STEPS.slice(0, index + 1)
    .map((s) => s.mask)
    .filter((m): m is string => Boolean(m));
