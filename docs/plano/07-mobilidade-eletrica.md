# Baterias e mobilidade elétrica (M25)

Trilha de especialização da Parte 5, pedida em dezembro de 2026, no mesmo formato das sete trilhas de `06-especializacoes.md`. O id do módulo e das aulas está em `src/course/curriculum.ts`.

**O que a pessoa consegue fazer no fim:** entender a bateria, o motor e a recarga de bicicletas, patinetes e carros elétricos, e diagnosticar por que uma bicicleta perdeu autonomia sem abrir o pacote de células.

Base que já existe: potência e energia (01.5), série e paralelo (02.2, 02.3), fontes reais e baterias (02.7), brushless (08.5), MOSFET (09.8), baterias e nobreak (10.3), bancos de lítio e BMS (20.6) e a instalação do carregador de carro (20.8).

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 25.1 | Células de lítio por dentro | 18650 e 21700, rolo de eletrodos, CID e válvula, NMC, LFP e LTO | Célula em corte e explodida; curvas de tensão das três químicas |
| 25.2 | Associar células em série e em paralelo | Notação SxP, energia, corrente por célula, tiras e solda a ponto | Montador de bateria; duas células em paralelo com cargas diferentes (circuito) |
| 25.3 | BMS, a placa que protege a bateria | Limites por grupo, MOSFETs, shunt, porta comum e separada, balanceamento | Bateria 10S4P com grupo fraco que derruba o BMS na subida; bateria em 3D |
| 25.4 | Carga lenta, carga rápida e vida útil | CC/CV, taxa C, "até 80 %", calor, tensão final e ciclos | Curva de carga e estimativa de vida |
| 25.5 | Motor brushless e o controlador | Motor de cubo, Hall, seis passos, controlador, kv, Contran 996/2023, testes | Comutação com sensor Hall defeituoso; motor em corte |
| 25.6 | Freio que devolve energia | Motor como gerador, ½mv², bateria cheia sem regeneração | Uma parada de bicicleta e de carro |
| 25.7 | Carregador de carro elétrico em casa | Lado do carro: fio piloto, estados A/B/C, PWM e corrente, carregador de bordo | Fio piloto (circuito); estação, cabo e carro limitando a corrente |
| 25.8 | Segurança: por que uma bateria pega fogo | Fuga térmica, quatro portas de entrada, sinais, onde carregar, incêndio e descarte | Balanço de calor de uma célula |
| 25.9 | Oficina: a bicicleta que perdeu autonomia | Roteiro de diagnóstico e decisão | Bancada com quatro casos; modo oficina |

Peças novas: `li-ion-cell` (célula cilíndrica em corte), `ebike-pack` (bateria 10S4P com BMS), dois circuitos e os modelos de `src/lessons/m25/`.

## Limites de segurança

| Assunto | O curso ensina | O curso não ensina |
|---|---|---|
| Bateria de bicicleta e patinete | Medir por fora, pelo carregador, pelo aplicativo do BMS e pelo conector de balanceamento | Abrir o pacote, soldar células, trocar grupo em casa |
| Carro elétrico | Recarga, fio piloto, conta de tempo | Medir ou desmontar a parte de alta tensão (cabos laranja) |
| Incêndio | Prevenção, sinais, sair e chamar o 193 | Combater o fogo |

## Normas e regras citadas

| Tema | Situação encontrada | Aula |
|---|---|---|
| Resolução Contran 996/2023 | Bicicleta elétrica: motor até 1.000 W, só com pedal assistido, sem acelerador, até 32 km/h | 25.5 |
| IEC 61851-1 | Estados do fio piloto (12, 9 e 6 V) e corrente = ciclo de trabalho × 0,6 A entre 10 e 85 % | 25.7 |
