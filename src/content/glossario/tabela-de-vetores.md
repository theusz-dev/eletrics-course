---
termo: "Tabela de vetores"
resumo: "Lista de endereços no começo da flash: a pilha inicial, o endereço do código de reset e o de cada tratador de interrupção."
sinonimos: ["vetor de interrupções"]
relacionados: [startup, interrupcao]
aula: m38-firmware-cortex-m/03-do-reset-ao-main
---
No Cortex-M, a primeira palavra é o valor inicial da pilha e a segunda, o endereço do Reset_Handler, com o bit 0 em 1.
