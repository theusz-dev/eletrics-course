---
termo: "Barreira de memória"
resumo: "Instrução que obriga os acessos à memória anteriores a terminarem antes de os seguintes começarem. No ARM: DMB, DSB e ISB."
relacionados: [cache]
aula: m46-assembly-arm/06-memoria-cache-e-barreiras
---
DMB ordena acessos; DSB espera todos terminarem; ISB esvazia o pipeline para que as instruções seguintes vejam a configuração nova.
