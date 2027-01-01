---
termo: "Linker script"
resumo: "Arquivo que diz ao ligador onde começam e quanto medem a flash e a RAM do chip, e em que ordem colocar o código e as variáveis."
relacionados: [toolchain]
aula: m37-c-para-embarcados/01-do-codigo-ao-chip
---
Tem extensão `.ld`. O fabricante fornece um para cada chip; o firmware pode ajustá-lo para reservar pilha, criar áreas de memória ou guardar dados num endereço fixo.
