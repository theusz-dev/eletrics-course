---
termo: "Seção .noinit"
resumo: "Região da RAM que o código de startup não zera, e que por isso sobrevive a um reset."
sinonimos: ["noinit"]
relacionados: [hardfault, watchdog]
aula: m41-arquitetura-de-firmware/07-erros-e-logs
---
Serve para guardar um log ou um registro de falha entre o momento do defeito e o próximo boot. Não sobrevive a uma queda de energia: para isso, é preciso a flash.
