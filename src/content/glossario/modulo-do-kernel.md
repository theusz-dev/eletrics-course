---
termo: "Módulo do kernel"
resumo: "Pedaço de código do kernel, geralmente um driver, compilado à parte (.ko) e carregado ou removido com o sistema rodando."
sinonimos: ["kernel module", ".ko"]
relacionados: [kernel, device-tree]
aula: m47-linux-embarcado/08-driver-do-kernel
---
Carregado com `insmod` ou `modprobe` e removido com `rmmod`. Precisa ter sido compilado para a versão exata do kernel que está rodando. As mensagens dele aparecem no `dmesg`.
