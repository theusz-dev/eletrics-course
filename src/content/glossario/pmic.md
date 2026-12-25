---
termo: PMIC
resumo: "Circuito integrado de gerenciamento de energia: recebe a tensão da bateria e gera, na ordem certa, as várias tensões de que o processador, as memórias e os sensores precisam."
sinonimos: [gerenciador de energia]
relacionados: [regulador-de-tensao, fonte-chaveada]
aula: m27-conserto-de-celulares/04-linhas-de-alimentacao
---
Nos celulares, o PMIC tem conversores chaveados para as linhas de corrente alta, cada um com a sua bobina na placa, e reguladores lineares para as linhas pequenas. Ele confere cada linha antes de ligar a seguinte e desliga tudo se uma delas falhar.
