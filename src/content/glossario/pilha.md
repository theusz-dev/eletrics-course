---
termo: "Pilha"
resumo: "Área da RAM onde ficam as variáveis locais, os argumentos e os endereços de retorno das funções. Cresce a cada chamada e encolhe quando a função termina."
sinonimos: ["stack"]
relacionados: [estouro-de-pilha, heap]
aula: m37-c-para-embarcados/05-onde-cada-variavel-mora
---
No Cortex-M, começa no fim da RAM e cresce para baixo. Se crescer demais, escreve por cima das variáveis globais sem aviso.
