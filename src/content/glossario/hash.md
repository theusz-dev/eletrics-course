---
termo: "Hash criptográfico"
resumo: "Conta que transforma qualquer quantidade de dados num resumo de tamanho fixo, como os 32 bytes do SHA-256, de um jeito que não dá para achar outra entrada com o mesmo resumo."
sinonimos: ["resumo criptográfico", "SHA-256", "função de hash"]
relacionados: [hmac, assinatura-digital, crc]
aula: m51-seguranca-de-firmware/02-criptografia-para-firmware
---
Trocar um único bit da entrada muda cerca de metade dos bits do resumo. Sozinho, não prova quem mandou: qualquer um calcula o hash de qualquer coisa.
