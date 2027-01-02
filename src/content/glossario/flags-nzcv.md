---
termo: "Flags NZCV"
resumo: "Os quatro bits de estado que as instruções aritméticas acendem: negativo, zero, carry (vai-um sem sinal) e overflow (estouro com sinal)."
sinonimos: ["APSR"]
relacionados: [thumb-2]
aula: m46-assembly-arm/02-instrucoes-thumb-2
---
Os desvios condicionais leem as flags. Comparações com sinal usam N e V (bge, blt); sem sinal, C e Z (bhs, blo).
