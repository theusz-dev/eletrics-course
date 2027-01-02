---
termo: "Contador de ciclos (DWT)"
resumo: "Um contador de 32 bits do Cortex-M3 e acima que soma um a cada ciclo do núcleo, usado para medir quanto tempo um trecho de código leva."
sinonimos: ["DWT_CYCCNT"]
relacionados: [simd]
aula: m46-assembly-arm/07-contar-ciclos-e-otimizar
---
Liga-se com o bit TRCENA do DEMCR e o CYCCNTENA do DWT_CTRL. Ler DWT->CYCCNT antes e depois dá a duração em ciclos.
