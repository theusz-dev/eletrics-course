---
termo: "Canário de pilha"
resumo: "Valor que o compilador coloca entre os vetores da função e o endereço de retorno e confere antes de voltar. Se mudou, houve estouro, e o programa para."
sinonimos: ["stack canary", "stack protector"]
relacionados: [estouro-de-buffer]
aula: m51-seguranca-de-firmware/07-falhas-de-memoria
---
Ligado no GCC com -fstack-protector-strong. Transforma um desvio perigoso num reinício controlado, mas não conserta a falha.
