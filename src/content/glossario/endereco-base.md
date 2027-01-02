---
termo: Endereço base
resumo: "Endereço de memória onde o primeiro byte de um arquivo binário fica quando o programa roda. No STM32, a flash começa em 0x0800_0000."
sinonimos: [base address, endereço de carga]
relacionados: [descompilador, ponteiro]
aula: m52-engenharia-reversa/05-ghidra
---
Com a base errada, todo ponteiro do firmware aponta para o lugar errado, e o descompilador não acha funções nem strings. A tabela de vetores denuncia a base certa.
