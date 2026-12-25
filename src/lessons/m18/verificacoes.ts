/**
 * Fault finding by checks (lessons 18.7, 18.9 and 18.10): each check is a
 * button with a normal result, and each fault changes some of them. The
 * drawings and simulations around it are in the .tsx files.
 */
export interface Check {
  id: string;
  label: string;
  /** Shown when the fault does not change this check. */
  normal: string;
}

export interface CheckFault {
  id: string;
  name: string;
  symptom: string;
  /** Check id → result with this fault. */
  results: Record<string, string>;
  cause: string;
}

export interface CheckBench {
  id: 'lavadora' | 'tv';
  title: string;
  lead: string;
  checks: Check[];
  faults: CheckFault[];
}

export const LAVADORA: CheckBench = {
  id: 'lavadora',
  title: 'A máquina de lavar para no meio',
  lead: 'Rode o ciclo e veja em que etapa ele para. Depois faça as verificações, com a máquina fora da tomada, e aponte a peça.',
  checks: [
    {
      id: 'agua',
      label: 'Abrir a torneira com a mangueira solta num balde',
      normal: 'Torneira: jato forte, filtro da entrada limpo',
    },
    { id: 'valvula', label: 'Medir a bobina da válvula', normal: 'Bobina da válvula: 1,0 kΩ' },
    {
      id: 'pressostato',
      label: 'Conferir a mangueira do pressostato e soprar de leve',
      normal: 'Mangueira encaixada; soprando, o pressostato estala',
    },
    { id: 'bomba', label: 'Medir o motor da bomba', normal: 'Motor da bomba: 40 Ω' },
    {
      id: 'filtro',
      label: 'Abrir a bomba e girar a hélice',
      normal: 'Bomba limpa, hélice gira aos trancos dos ímãs',
    },
    { id: 'trava', label: 'Medir a bobina da trava', normal: 'Bobina da trava: 120 Ω' },
    {
      id: 'isolacao',
      label: 'Medir da bomba para o gabinete',
      normal: 'Da bomba para o gabinete: OL',
    },
  ],
  faults: [
    {
      id: 'valvula',
      name: 'Bobina da válvula aberta',
      symptom: 'Liga, faz os bipes de sempre, mas não entra água.',
      results: { valvula: 'Bobina da válvula: OL' },
      cause:
        'A placa pede água, mas a bobina está aberta e a válvula não abre. Troque a válvula por outra de mesma tensão e mesmo número de vias.',
    },
    {
      id: 'bomba',
      name: 'Bomba travada por objeto',
      symptom: 'Lava e para com a água suja dentro.',
      results: { filtro: 'Há uma moeda e um grampo prendendo a hélice' },
      cause:
        'O motor da bomba está bom, mas a hélice não gira. Tire o objeto, confira se a hélice não quebrou e oriente o dono a esvaziar os bolsos.',
    },
    {
      id: 'mangueira',
      name: 'Mangueira do pressostato solta',
      symptom: 'Enche sem parar, até quase transbordar.',
      results: { pressostato: 'A mangueira está solta do pressostato' },
      cause:
        'Sem a pressão do ar da mangueira, a placa acha que o tanque está vazio. Encaixe a mangueira, ou troque-a se estiver ressecada ou furada.',
    },
    {
      id: 'trava',
      name: 'Trava da tampa aberta',
      symptom: 'Lava, escoa a água, mas a roupa sai pingando.',
      results: { trava: 'Bobina da trava: OL' },
      cause:
        'A placa não recebe a confirmação de tampa travada e não deixa o cesto girar rápido. Troque a trava. Nunca a elimine com um fio.',
    },
    {
      id: 'fuga',
      name: 'Bomba com fuga para o gabinete',
      symptom: 'O DR do quadro desarma no meio do ciclo, sempre no mesmo ponto.',
      results: { isolacao: 'Da bomba para o gabinete: 3 kΩ' },
      cause:
        'A água entrou no motor da bomba. Quando ela é ligada, a corrente foge para o gabinete e o DR desarma, como deve. Troque a bomba e meça a isolação de novo.',
    },
  ],
};

export const TV: CheckBench = {
  id: 'tv',
  title: 'A TV de LED não mostra imagem',
  lead: 'As medidas de tensão são feitas no lado frio, no conector entre a fonte e a placa principal. As de resistência, com a TV fora da tomada e o capacitor grande já descarregado.',
  checks: [
    { id: 'fusivel', label: 'Medir o fusível da fonte (fora da tomada)', normal: 'Fusível: 0,1 Ω' },
    {
      id: 'chave',
      label: 'Medir o MOSFET, de dreno a fonte (fora da tomada)',
      normal: 'MOSFET, de dreno a fonte: sem curto',
    },
    {
      id: 'olhar',
      label: 'Olhar os capacitores do secundário',
      normal: 'Capacitores: topo plano, sem vazamento',
    },
    { id: 'v5', label: 'Medir o 5 V de espera', normal: '5 V de espera: 5,1 V, firme' },
    {
      id: 'pson',
      label: 'Medir o sinal de ligar (PS_ON)',
      normal: 'PS_ON, com a TV ligada no controle: 3,2 V',
    },
    { id: 'v12', label: 'Medir o 12 V', normal: '12 V: 12,2 V' },
    { id: 'blon', label: 'Medir o sinal da luz de fundo (BL_ON)', normal: 'BL_ON: 3,2 V' },
    {
      id: 'lanterna',
      label: 'Encostar uma lanterna na tela',
      normal: 'Com a lanterna não se vê nenhuma imagem',
    },
  ],
  faults: [
    {
      id: 'led',
      name: 'Barra de LED aberta',
      symptom: 'Tem som, troca de canal, mas a tela fica preta. Às vezes pisca uma luz ao ligar.',
      results: { lanterna: 'Com a lanterna aparece a imagem, bem fraca' },
      cause:
        'A imagem está lá, falta a luz de trás. Um LED aberto interrompe a barra inteira, porque eles estão em série. Trocam-se as barras, com muito cuidado ao desmontar a tela.',
    },
    {
      id: 'capacitor',
      name: 'Capacitor do secundário estufado',
      symptom: 'O LED vermelho pisca e a TV demora vários minutos para ligar, ou desiste.',
      results: {
        olhar: 'Um capacitor de 1.000 µF está com o topo estufado',
        v5: '5 V de espera: oscila entre 3,6 V e 4,4 V',
        pson: 'PS_ON: aparece e some',
        v12: '12 V: 0 V',
        blon: 'BL_ON: 0 V',
      },
      cause:
        'O capacitor perdeu capacitância e a ESR subiu. Troque por um de baixa ESR, 105 °C, mesma capacitância e tensão igual ou maior, respeitando a polaridade.',
    },
    {
      id: 'mosfet',
      name: 'MOSFET do primário em curto',
      symptom: 'Morta depois de uma tempestade. Nem o LED vermelho acende.',
      results: {
        fusivel: 'Fusível: OL, com o vidro escurecido',
        chave: 'MOSFET, de dreno a fonte: 0,2 Ω',
        v5: '5 V de espera: 0 V',
        pson: 'PS_ON: 0 V',
        v12: '12 V: 0 V',
        blon: 'BL_ON: 0 V',
      },
      cause:
        'O fusível abriu porque o MOSFET entrou em curto. Trocar só o fusível queima o novo na hora. Troca-se a placa da fonte ou, na mão de um técnico, o MOSFET e as peças que ele levou junto.',
    },
    {
      id: 'placa',
      name: 'Placa principal não manda ligar',
      symptom: 'O LED vermelho fica aceso, firme, e nada acontece pelo controle nem pelo botão.',
      results: {
        pson: 'PS_ON, com a TV ligada no controle: 0 V',
        v12: '12 V: 0 V',
        blon: 'BL_ON: 0 V',
      },
      cause:
        'A fonte está boa: ela espera uma ordem que não chega. O defeito está na placa principal, que se troca inteira, pelo código impresso nela.',
    },
  ],
};

/** Fault number `turn`, in a fixed order (the first page load is the same for everyone). */
export const checkFault = (bench: CheckBench, turn: number): CheckFault =>
  bench.faults[turn % bench.faults.length]!;

export const checkResult = (bench: CheckBench, fault: CheckFault, check: string): string =>
  fault.results[check] ?? bench.checks.find((c) => c.id === check)!.normal;
