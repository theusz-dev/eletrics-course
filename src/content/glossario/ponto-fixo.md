---
termo: "Ponto fixo"
resumo: "Representar números com vírgula como inteiros com uma escala combinada. Q15 usa 16 bits, com 15 depois da vírgula: de −1 a quase +1."
sinonimos: ["Q15"]
relacionados: [simd]
aula: m46-assembly-arm/07-contar-ciclos-e-otimizar
---
Multiplicar dois Q15 dá um Q30, que se desloca 15 bits para voltar a Q15. É o formato natural do processamento de sinais em microcontroladores sem FPU, ou quando o SIMD compensa.
