---
termo: "Buffer circular"
resumo: "Vetor de tamanho fixo usado como fila, com um índice de escrita e um de leitura que voltam ao começo quando chegam ao fim."
sinonimos: ["ring buffer", "fila circular"]
relacionados: [interrupcao, uart]
aula: m37-c-para-embarcados/08-arrays-strings-e-buffer-circular
---
É a peça que guarda os bytes que chegam pela serial na interrupção até o programa principal ter tempo de lê-los.
