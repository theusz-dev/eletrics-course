# Como se faz um chip (M35)

Plano de dezembro de 2026, no mesmo formato das trilhas de `06-especializacoes.md`. Os ids do módulo e das aulas estão em `src/course/curriculum.ts`.

A trilha soma 10 aulas num módulo próprio (M35). No fim, a pessoa entende como um processador é fabricado, do quartzo ao chip testado e encapsulado: o transistor MOS e o par CMOS, o cristal de silício, a fotolitografia, a dopagem e as camadas, os fios de cobre, os limites do encolhimento (Dennard, FinFET, porta envolvente), a sala limpa, o rendimento e a montagem. A oficina monta portas CMOS reais na protoboard.

Base que já existe, e que o M35 não repete: semicondutores, dopagem e junção PN (09.1), MOSFET de potência, limiar e estática (09.8), níveis lógicos e portas (11.1 e 11.2), pull-up, pull-down e entrada flutuante (11.3), flip-flops e memória (11.4).

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 35.1 | Do transistor ao chip | Circuito integrado, processo planar, escala, anatomia de um processador, separação por desempenho | Régua do wafer ao átomo; wafer e chip aberto em 3D |
| 35.2 | O transistor MOS do chip | Estrutura, canal de inversão, CMOS, inversor, potência $\alpha N C V^2 f$ | Inversor CMOS no simulador; transistor ampliado com o canal em 3D |
| 35.3 | Da areia ao wafer | Silício metalúrgico, processo Siemens, pureza em noves, Czochralski, serra de fio e polimento | Pureza × dopagem; lingote e wafer em 3D |
| 35.4 | Fotolitografia | Etapas, difração, Rayleigh, imersão, EUV, padrão múltiplo, OPC | Imagem aérea de linhas e espaços para cada luz |
| 35.5 | Dopar, depositar e gravar | Oxidação, CVD/PVD/ALD, implantação iônica, recozimento, gravação úmida e por plasma | Perfil de implante com junção e tempo de feixe |
| 35.6 | Passo a passo de um inversor CMOS | Isolamento, poço, óxido, porta autoalinhada, fonte e dreno, siliceto, contatos, metal 1, células e regras | Corte do inversor em 10 etapas; transistor 3D montado por etapa |
| 35.7 | Os fios do chip | Camadas, RC distribuído, resistividade dos fios finos, damasceno, CMP, eletromigração | Atraso de um fio por camada e comprimento; pilha de metais em 3D |
| 35.8 | Lei de Moore, FinFET e o limite do encolhimento (A) | Moore, Dennard, 60 mV por década, fim do clock, FinFET, porta envolvente, nomes dos nós | Escalonamento em três regimes; plano, FinFET e porta envolvente em 3D |
| 35.9 | Sala limpa, teste e encapsulamento | ISO 14644-1, rendimento de Poisson, chips por wafer, custo, teste no wafer, solda de fio, flip-chip, chiplets | Mapa do wafer com defeitos sorteados |
| 35.10 | Oficina: portas CMOS na protoboard | Redes série e paralelo, NAND e NOR, 4069 e 4011, curva de transferência, entrada solta | Monte a porta; NAND no simulador; oficina guiada |

Peças novas: seis peças 3D (`mos-transistor`, `finfet`, `interconnect-stack`, `silicon-wafer`, `silicon-ingot`, `chip-package`) e dois circuitos (`m35/inversor-cmos`, `m35/porta-nand`) com os dispositivos `nmos` e `pmos` que já existiam. Nenhum dispositivo novo no motor.

## Arquivos

- `src/content/modulos/m35-fabricacao-de-chips.yaml` e `src/content/trilhas/fabricacao-de-chips.yaml` (`grupo: aprofundar`, `ordem: 22`).
- Aulas em `src/content/aulas/m35-fabricacao-de-chips/` e o que elas usam em `src/lessons/m35/`.
- Oficina `src/lessons/m35/oficinas/portas-cmos.ts`.

## Valores e fontes

Os números do texto são típicos e aparecem como tal: tabelas LSS de alcance de íons no silício, critério de Rayleigh com as aberturas numéricas usuais de cada geração de máquina, classes da ISO 14644-1, espessuras SEMI dos wafers (775 µm para 300 mm), 60 mV por década a 300 K. Custos de wafer e de máscaras aparecem só como ordem de grandeza. Nomes de empresas podem aparecer no texto; nenhuma peça 3D tem marca.

## Segurança

Todas as aulas são `seguranca: nenhum`, menos a oficina (`baixa-tensao`, 5 V). O texto avisa sobre estática, ácidos usados para abrir chips (não tentar em casa), ácido fluorídrico, pó de sílica, lasers e gases tóxicos de fábrica, sempre como informação, sem procedimento.
