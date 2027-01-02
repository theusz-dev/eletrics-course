---
termo: "HAL"
resumo: "Camada de abstração do hardware: funções que escondem os registradores dos periféricos de um microcontrolador."
sinonimos: ["camada de abstração do hardware"]
relacionados: [bsp, driver]
aula: m41-arquitetura-de-firmware/02-camadas
---
Acima da HAL, o código chama gpio_escrever ou i2c_ler sem saber em que endereço fica cada registrador. Trocar de microcontrolador passa a exigir só uma HAL nova. Os fabricantes oferecem HALs prontas; muitas empresas escrevem a própria, menor.
