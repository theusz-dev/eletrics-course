---
termo: "TrustZone"
resumo: "Recurso dos processadores ARM que divide o chip em um lado seguro e um lado comum, com memórias e periféricos que o lado comum não consegue acessar."
sinonimos: ["TrustZone-M", "ambiente de execução confiável", "TEE"]
relacionados: [elemento-seguro]
aula: m51-seguranca-de-firmware/04-guardar-chaves
---
Existe nos Cortex-M23, M33, M55 e M85. O código com chaves fica no lado seguro; uma falha no código de rede, no lado comum, não chega até elas.
