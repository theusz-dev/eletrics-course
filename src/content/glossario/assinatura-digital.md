---
termo: "Assinatura digital"
resumo: "Valor que só o dono de uma chave privada consegue produzir sobre uns dados, e que qualquer um confere com a chave pública correspondente."
sinonimos: ["ECDSA", "Ed25519", "chave pública", "chave privada"]
relacionados: [hash, hmac, boot-seguro]
aula: m51-seguranca-de-firmware/02-criptografia-para-firmware
---
É a base do boot seguro e da atualização assinada: o aparelho guarda só a chave pública, que não serve para assinar, e a chave privada fica na empresa.
