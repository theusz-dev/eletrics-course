---
termo: SPI
resumo: 'Ligação serial de quatro fios (relógio, dados de ida, dados de volta e seleção do chip) entre um microcontrolador e um chip vizinho, como um display pequeno ou um cartão de memória. É bem mais rápida que o I²C.'
sinonimos: [barramento SPI, interface SPI]
relacionados: [i2c, microcontrolador]
aula: m34-telas-e-displays/09-sinais-de-video
---
Os fios costumam se chamar SCK (relógio), MOSI (dados do microcontrolador para o chip), MISO (dados de volta) e CS (seleção do chip). Cada chip ligado ao mesmo barramento tem o seu fio CS. Displays pequenos chegam a dezenas de Mbit/s em SPI, por isso ela é a escolha para telas coloridas em projetos.
