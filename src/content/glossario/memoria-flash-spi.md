---
termo: "Memória flash SPI"
resumo: "Chip de memória não volátil lido e gravado por SPI, usado para registrar dados, guardar configurações e imagens de atualização."
sinonimos: ["flash NOR serial"]
relacionados: [spi]
aula: m40-protocolos-e-drivers/04-spi-a-fundo
---
Gravar só transforma bits 1 em 0; para voltar a 1 é preciso apagar um setor inteiro. Toda gravação precisa de um comando de liberação (WREN) antes.
