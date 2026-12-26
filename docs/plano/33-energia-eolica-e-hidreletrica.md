# Energia eólica e hidrelétrica (M33)

Plano de dezembro de 2026, no mesmo formato das trilhas de `06-especializacoes.md`. Os ids do módulo e das aulas estão em `src/course/curriculum.ts`.

A trilha soma 10 aulas num módulo próprio (M33). No fim, a pessoa entende como a água e o vento viram energia elétrica, do riacho e do vento até a saída da usina, como as usinas mantêm a rede em 60 Hz e como uma rede com muita geração por conversores muda esse controle. Ela também dimensiona, liga e conserta uma microcentral hidrelétrica de sítio. A transmissão, depois da saída da usina, fica para outra trilha.

Base que já existe, e que o M33 não repete: indução e gerador (05.3), CA, frequência e n = 120·f/p (06.1), potência e fator de potência (06.5), trifásico (06.7), motor de indução (08.3), alternador do carro (22.3), MPPT, inversor e anti-ilhamento (20.3 e 20.4).

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 33.1 | Da água e do vento à usina | Matriz elétrica, cadeia da usina, potência e energia, fator de capacidade, complementaridade rio e vento, SIN e ONS | Energia de cada mês de cinco tipos de usina |
| 33.2 | A potência da água | P = ρ·g·Q·H·η, queda bruta e líquida, perda no conduto (Darcy-Weisbach), energia do reservatório, golpe de aríete | Pequena central com queda, vazão e conduto |
| 33.3 | Turbinas Pelton, Francis e Kaplan | Ação e reação, os tipos, rotação específica, polos e rotação síncrona, cavitação, Itaipu em 50 e 60 Hz | Mapa queda × vazão com a turbina, a rotação e os polos; turbina Pelton e turbina Francis em 3D |
| 33.4 | O gerador síncrono | Estator, polos salientes, excitação, ângulo de carga, P = E·V·sen δ/X, perda de sincronismo, reativo pelo campo | Gerador de 700 MVA na rede com diagrama de fasores; gerador de hidrelétrica em 3D |
| 33.5 | Sincronizar o gerador com a rede | Quatro condições, tensão sobre o disjuntor aberto, corrente de fechamento, sincronoscópio, lâmpadas, relé de sincronismo | Sincronoscópio animado com disjuntor |
| 33.6 | O controle que mantém os 60 Hz | Inércia e taxa de queda, regulação primária com estatismo, reserva girante, CAG, alívio de carga (ERAC) | Perda de uma usina numa rede de 80 GW, frequência por 2 minutos |
| 33.7 | A potência do vento | ½·ρ·A·v³, limite de Betz, Cp e λ, curva de potência, Weibull, vento com a altura | Curva de potência com a distribuição de ventos e a energia do ano |
| 33.8 | O aerogerador por dentro | Pás, cubo, nacele, giro, caixa multiplicadora e acionamento direto, DFIG e conversor pleno, regiões de operação | Controle do aerogerador de 0 a 30 m/s; aerogerador em 3D |
| 33.9 | Conversores, rede e a inércia que falta (A) | Conversor sem inércia, inércia efetiva, inércia sintética, formadores de rede, compensador síncrono, suportabilidade, apagão de 2023 | A mesma perda com até 80 % de geração por conversores |
| 33.10 | Oficina: a microcentral do sítio | Medir queda e vazão, dimensionar, controlador de carga e lastro, ligação isolada da rede, diagnóstico | Oficina guiada e sete microcentrais com problema; turbina Pelton em 3D |

Peças novas: quatro peças 3D (turbina Pelton, turbina Francis, gerador de hidrelétrica de polos salientes e aerogerador em tamanho real). Não há dispositivo novo no motor: as simulações são modelos próprios em `src/lessons/m33/` (rede de uma área com inércia, estatismo, CAG e alívio de carga; gerador síncrono de rotor liso; rotor eólico com a curva de Cp de Heier ajustada para λ ≈ 8 e Cp ≈ 0,48), todos testados em `m33.test.ts`.

## Arquivos

- `src/content/modulos/m33-energia-eolica-e-hidreletrica.yaml` e `src/content/trilhas/energia-eolica-e-hidreletrica.yaml` (`grupo: aprofundar`, `ordem: 20`).
- Aulas em `src/content/aulas/m33-energia-eolica-e-hidreletrica/` e o que elas usam em `src/lessons/m33/`.
- Peças 3D novas em `src/three/parts/`.

## Valores e fontes

Números do Brasil arredondados e marcados como típicos: potência hidrelétrica e eólica instalada (ANEEL e ABEEólica, fim de 2025), unidades de Itaipu (20 de 700 MW, 78 polos a 92,3 rpm em 60 Hz e 66 polos a 90,9 rpm em 50 Hz), o apagão de 15 de agosto de 2023 (relatório de análise do ONS). Os estágios do alívio de carga seguem um estudo típico, com o primeiro em 58,5 Hz; o texto diz que os ajustes oficiais são do ONS.

## Limites de segurança e legais

| Assunto | O curso ensina | O curso não ensina |
|---|---|---|
| Microcentral | Isolada, só para a casa, com chave reversora, DR, DPS e aterramento | Ligar gerador em paralelo com a rede da distribuidora ou numa tomada |
| Uso da água | Que pode precisar de autorização do órgão estadual | Obras no leito sem autorização |
| Aerogeradores e usinas | Como funcionam e o que os técnicos fazem | Subir em torre, entrar em casa de máquinas ou mexer em equipamento de usina |

As aulas 33.1 a 33.9 usam `seguranca: nenhum`. A oficina 33.10 usa `seguranca: rede`, abre com o aviso de segurança na rede elétrica e repete os riscos da água (sucção da grade, golpe de aríete, turbina disparada).
