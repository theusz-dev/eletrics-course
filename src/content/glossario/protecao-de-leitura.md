---
termo: "Proteção de leitura"
resumo: "Configuração do microcontrolador que impede uma sonda de depuração de ler a flash e, no nível mais alto, desliga a porta de depuração para sempre."
sinonimos: ["RDP", "readout protection", "APPROTECT"]
relacionados: [efuse]
aula: m51-seguranca-de-firmware/05-travar-depuracao-e-flash
---
Nos STM32 são três níveis: 0 (aberto), 1 (flash protegida, reversível apagando tudo) e 2 (permanente). Outros fabricantes têm equivalentes com outros nomes.
