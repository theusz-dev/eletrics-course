---
termo: "Driver"
resumo: "Código que esconde os detalhes de um periférico ou chip atrás de uma interface simples para o resto do firmware."
sinonimos: ["device driver"]
relacionados: [i2c, spi]
aula: m40-protocolos-e-drivers/06-como-se-escreve-um-driver
---
Um bom driver devolve um status em cada chamada, tem tempo limite em toda espera e não decide sozinho o que a aplicação faz com um erro.
