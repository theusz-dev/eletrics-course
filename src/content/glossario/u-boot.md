---
termo: "U-Boot"
resumo: "Bootloader mais usado em placas Linux embarcadas: inicia a memória, carrega o kernel e o device tree e passa o controle ao kernel."
sinonimos: ["bootloader", "carregador de boot"]
relacionados: [kernel, device-tree, atualizacao-ab]
aula: m47-linux-embarcado/02-do-boot-ao-shell
---
Tem um prompt próprio (`=>`) no console serial, variáveis como `bootcmd` e `bootargs` e comandos para ler cartões, memórias e a rede. Em muitas placas, uma primeira etapa pequena (SPL) roda antes dele para iniciar a DRAM.
