---
termo: "Devicetree"
resumo: "Arquivo de texto que descreve o hardware da placa (qual periférico existe, em que pino está o LED, qual sensor está no I2C), lido pelo build e não pelo código."
sinonimos: [device tree, árvore de dispositivos, DTS, overlay]
relacionados: [kconfig, registrador]
aula: m49-zephyr-e-lorawan/02-kconfig-e-devicetree
---
No Zephyr e no Linux embarcado, trocar um pino é mudar uma linha do devicetree, sem tocar no código C.
