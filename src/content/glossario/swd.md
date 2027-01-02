---
termo: "SWD"
resumo: "Serial Wire Debug: interface de depuração dos microcontroladores ARM com dois fios (SWDIO e SWCLK), usada para gravar o firmware, parar o processador e ler a memória."
sinonimos: ["Serial Wire Debug"]
relacionados: [jtag, breakpoint, microcontrolador]
aula: m45-carreira-em-embarcados/02-depuracao-com-swd
---
Usa menos pinos que o JTAG e é o padrão nas placas com Cortex-M. A sonda (ST-LINK, J-Link, CMSIS-DAP) faz a ponte entre o computador e esses dois fios.
