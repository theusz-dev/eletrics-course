---
termo: "pino de boot"
resumo: "Pino lido uma única vez, no reset, que decide como o chip inicia: BOOT0 no STM32; GPIO0, GPIO2, GPIO12 e GPIO15 no ESP32."
relacionados: [gpio, pull-up]
aula: m39-hardware-para-firmware/03-clock-reset-e-boot
---
A documentação do ESP32 chama de strapping pins. O que estiver ligado a eles no reset manda, não o firmware.
