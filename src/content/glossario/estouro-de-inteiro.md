---
termo: "Estouro de inteiro"
resumo: "Quando o resultado de uma conta não cabe no tipo da variável e sobram só os bits mais baixos. Um uint8_t com 255 + 1 vira 0."
sinonimos: ["overflow"]
relacionados: [complemento-de-dois]
aula: m37-c-para-embarcados/02-tipos-de-tamanho-fixo
---
Em C, o estouro de tipos sem sinal dá a volta por regra da linguagem; o de tipos com sinal é comportamento indefinido.
