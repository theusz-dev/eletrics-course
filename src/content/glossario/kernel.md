---
termo: "Kernel"
resumo: "O núcleo do sistema operacional: gerencia a memória, os processos e os drivers, e é o único que fala direto com o hardware."
sinonimos: ["núcleo"]
relacionados: [device-tree, modulo-do-kernel, sistema-de-arquivos-raiz]
aula: m47-linux-embarcado/02-do-boot-ao-shell
---
No Linux embarcado, o kernel é carregado pelo U-Boot, lê o device tree para saber que hardware existe e monta o sistema de arquivos raiz. Os programas comuns rodam fora dele, no espaço do usuário.
