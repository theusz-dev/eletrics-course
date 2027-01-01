---
termo: "Máscara de bits"
resumo: "Número com 1 só nos bits que se quer mexer ou testar, como `1u << 5`. Com &, | e ^, muda ou lê esses bits sem alterar os outros."
sinonimos: ["máscara"]
relacionados: [registrador, bit]
aula: m37-c-para-embarcados/03-bits-e-mascaras
---
Ligar: `REG |= m`. Desligar: `REG &= ~m`. Inverter: `REG ^= m`. Testar: `REG & m`.
