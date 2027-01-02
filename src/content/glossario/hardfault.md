---
termo: "HardFault"
resumo: "Exceção do Cortex-M que o processador dispara quando algo dá muito errado: acesso a endereço inválido, instrução indefinida, pilha estourada."
sinonimos: ["falha grave"]
relacionados: [interrupcao, registrador, ponteiro]
aula: m45-carreira-em-embarcados/02-depuracao-com-swd
---
Ao entrar na falha, o processador empilha os registradores, incluindo o PC da instrução que falhou. Os registradores CFSR, HFSR e BFAR dizem o tipo e o endereço.
