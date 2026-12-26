# Da usina à tomada: o caminho da energia (M36)

Plano de dezembro de 2026, no mesmo formato das trilhas de `06-especializacoes.md`. Os ids do módulo e das aulas estão em `src/course/curriculum.ts`.

A trilha soma 10 aulas num módulo próprio (M36). No fim, a pessoa entende por que a energia viaja em alta tensão, reconhece cada equipamento do caminho (torres, isoladores, subestação, poste, medidor), sabe ler a conta de luz e, quando falta energia, descobre de casa e com segurança se o problema é dela, da rua, do bairro ou do sistema.

Base que já existe, e que o M36 não repete: potência e energia (01.5), transformador e relação de espiras (05.4), valor eficaz (06.2), fator de potência (06.5), fases, √3, neutro e neutro rompido (06.7), padrão de entrada, leitura do medidor e quadro (07.1), disjuntor, DR e DPS (07.3). A geração (turbinas, eólica e hidrelétrica) fica com o módulo de energia eólica e hidrelétrica; aqui a trilha começa na saída da usina.

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 36.1 | O caminho completo da energia | Usina, subestações, transmissão, distribuição, poste, medidor; níveis de tensão; SIN e ONS; quem cuida de cada parte | Etapas com tensão e corrente para 300 MW; mapa 3D do caminho |
| 36.2 | Por que transmitir em alta tensão | P = V·I, perda = R·I², a mesma potência com menos corrente, queda de tensão, limite térmico do cabo, por que não tensão infinita | **Simulador de perdas na linha** (potência, tensão, distância, cabo, circuitos); bancada com a linha em miniatura com e sem transformadores |
| 36.3 | O transformador que eleva e o que abaixa | Elevador e abaixador, relação, ligação triângulo-estrela, perdas no ferro e no cobre, óleo e radiadores, comutador de taps sob carga, faixa adequada | Barra de 13,8 kV ao longo do dia com comutador manual ou automático; transformador de força em 3D |
| 36.4 | O sistema trifásico na rede | Potência constante, menos metal de cabo, sem neutro na transmissão, triângulo na média tensão e estrela na baixa, desequilíbrio | Potência instantânea de uma e três fases, metal de cada sistema |
| 36.5 | A torre por dentro | Cabo de alumínio com alma de aço, feixes, efeito corona, cadeias de isoladores, cabo para-raios e fibra, flecha e temperatura, faixa de servidão | Vão de 138 kV com temperatura, corrente e árvore; torre em 3D (138 kV, 500 kV e CC) |
| 36.6 | Corrente contínua em longas distâncias | Por que CC em distância longa, estações conversoras, bipolo, Itaipu (50 Hz para 60 Hz, ±600 kV), rio Madeira e Belo Monte | Custo e perda de CA e CC contra a distância, com a opção de frequências diferentes |
| 36.7 | A subestação | Barramento, disjuntor a SF6, seccionadora e corte visível, TC e TP, para-raios, relé, religamento, intertravamento, manobra e liberação de linha | Manobra para liberar a linha, com e sem intertravamento; proteção de alimentador com religamento; vão de subestação em 3D |
| 36.8 | O poste da rua | Rede primária, chave fusível, para-raios, transformador de poste, rede secundária multiplexada, faixa adequada de tensão, queda no fim da rua | Rua ao longo do dia com casas, comprimento, transformador e estação; poste em 3D |
| 36.9 | O medidor e a conta de luz | Medidor eletrônico, constante e LED de pulsos, leitura, tarifa (TE e TUSD), custo de disponibilidade, bandeiras, tributos, iluminação pública, para onde vai o dinheiro | Conta montada a partir das leituras; medidor em 3D |
| 36.10 | Oficina: descobrir a causa de um apagão | Do tamanho do problema à causa: disjuntor geral, falta de fase, elo fusível, religamento bloqueado, piscada, apagão regional, neutro rompido; o que o morador faz e o que não faz | Sete chamados com verificações seguras |

Peças 3D novas: torre de transmissão, transformador de força, vão de subestação, poste com transformador, medidor de energia e o mapa do caminho da energia.

## Arquivos

- `src/content/modulos/m36-da-usina-a-tomada.yaml` e `src/content/trilhas/da-usina-a-tomada.yaml` (`grupo: aprofundar`, `ordem: 23`).
- Aulas em `src/content/aulas/m36-da-usina-a-tomada/` e o que elas usam em `src/lessons/m36/`.
- Peças 3D novas em `src/three/parts/`, com as partes comuns em `_grid-kit.tsx`.

## Fontes dos números

- Elos de Itaipu: dois bipolos de ±600 kV e 3.150 MW cada, de Foz do Iguaçu a Ibiúna (SP), perto de 800 km, com a energia de 50 Hz do lado paraguaio.
- Belo Monte: ±800 kV, Xingu–Estreito com cerca de 2.090 km e Xingu–Terminal Rio com cerca de 2.540 km.
- Apagão de 15 de agosto de 2023: começou no desligamento da linha Quixadá–Fortaleza II; o relatório do ONS apontou o desempenho dos controles de usinas eólicas e solares abaixo do declarado; foram cortados 23.368 MW dos 67.507 MW atendidos.
- Bandeiras de 2025 por 100 kWh: amarela R$ 1,885, vermelha 1 R$ 4,463, vermelha 2 R$ 7,877.
- Faixa adequada da tensão em 220/127 V (PRODIST, módulo 8): de 117 V a 133 V e de 202 V a 231 V.
- Divisão típica da conta (Abradee, com dados da ANEEL): energia cerca de 30 %, transmissão 10 %, distribuição 26 %, encargos 15 %, tributos 18 %.

Tarifas, tributos e bandeiras mudam: as aulas e o simulador dizem que os valores são típicos e de quando.

## Limites de segurança

| Assunto | O curso ensina | O curso não ensina |
|---|---|---|
| Rede da distribuidora | O que é cada peça do poste e como reconhecer um defeito do chão | Subir no poste, mexer em chave fusível, ramal, medidor ou lacre |
| Fio caído | Afastar todos, não tocar nem com objeto, ligar para a distribuidora e para o 193 | Tirar o fio do caminho |
| Linhas de transmissão | Por que há faixa de servidão e por que não soltar pipa, empinar drone ou podar árvore perto | Qualquer trabalho perto da linha |
| Subestação | Como funcionam a manobra e o intertravamento | Entrar em subestação ou operar equipamento (NR-10 e treinamento próprio) |
| Falta de energia em casa | Olhar o quadro, testar tomadas, medir com o multímetro com as regras da aula de segurança | Abrir o padrão de entrada ou mexer antes do medidor |

As aulas 36.8 a 36.10 usam `seguranca: rede`; as outras são conceituais e usam `nenhum`.
