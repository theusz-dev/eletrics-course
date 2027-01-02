---
termo: "HardFault"
resumo: "Exceção do Cortex-M para falhas graves: acesso a endereço inválido, instrução inválida ou uma falha que não pôde ser tratada."
sinonimos: ["falha grave"]
relacionados: [tabela-de-vetores, interrupcao, registrador]
aula: m38-firmware-cortex-m/03-do-reset-ao-main
---
Os registradores de status de falha do SCB dizem a causa e o endereço. Ler esses registradores é a primeira coisa a fazer ao depurar um.
