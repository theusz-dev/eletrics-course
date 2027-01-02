---
termo: "Atualização A/B"
resumo: "Esquema com duas cópias do sistema: a versão nova é gravada na cópia parada e só passa a valer depois de iniciar e ser confirmada."
sinonimos: ["A/B update", "dual copy"]
relacionados: [u-boot, sistema-de-arquivos-raiz, watchdog]
aula: m47-linux-embarcado/09-servicos-e-atualizacao
---
Uma queda de energia no meio nunca deixa o produto sem sistema, e uma versão com defeito volta sozinha para a anterior. RAUC, SWUpdate e Mender implementam o esquema no Linux.
