---
termo: JEDEC ID
resumo: "Três bytes que uma memória flash SPI devolve ao comando 0x9F: fabricante, tipo e capacidade. O último é o expoente: 0x16 quer dizer 2²² bytes, 4 MB."
sinonimos: [RDID, identificação da flash]
relacionados: [imagem-de-flash, spi]
aula: m52-engenharia-reversa/04-ler-a-flash
---
É a primeira coisa que um gravador lê. Se vier FF FF FF ou 00 00 00, o problema é de ligação ou de alimentação, não da memória.
