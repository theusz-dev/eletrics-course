---
termo: "Estouro de buffer"
resumo: "Escrita que passa do fim de um vetor e atinge a memória vizinha, como outras variáveis ou o endereço de retorno da função."
sinonimos: ["buffer overflow", "estouro de pilha (de vetor)"]
relacionados: [canario-de-pilha, pilha]
aula: m51-seguranca-de-firmware/07-falhas-de-memoria
---
É a falha de segurança mais antiga e ainda uma das mais comuns em firmware escrito em C. Conferir o tamanho antes de copiar evita.
