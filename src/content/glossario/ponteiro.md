---
termo: "Ponteiro"
resumo: "Variável que guarda um endereço de memória. Com `*p` se lê ou escreve o valor nesse endereço; o tipo do ponteiro diz quantos bytes acessar."
sinonimos: ["apontador"]
relacionados: [registrador]
aula: m37-c-para-embarcados/04-ponteiros
---
`&x` dá o endereço de `x`. Somar 1 a um ponteiro avança um elemento do tipo apontado, não um byte. Em firmware, ponteiros são o jeito de acessar registradores pelo endereço.
