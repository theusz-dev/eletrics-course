---
termo: "Open-drain"
resumo: "Saída que só puxa a linha para 0 V; no nível alto ela solta a linha, e um resistor de pull-up define a tensão."
sinonimos: ["dreno aberto", "coletor aberto"]
relacionados: [pull-up, gpio]
aula: m38-firmware-cortex-m/05-gpio-por-registradores
---
Permite ligar várias saídas na mesma linha sem curto, como no I2C. O oposto é a saída push-pull, que força os dois níveis.
