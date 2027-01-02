---
termo: "Sistema de arquivos raiz"
resumo: "A partição montada como / no boot, com o init, as bibliotecas, os programas e as configurações do sistema."
sinonimos: ["rootfs", "root filesystem"]
relacionados: [kernel, atualizacao-ab, buildroot]
aula: m47-linux-embarcado/02-do-boot-ao-shell
---
O kernel monta a partição indicada em `root=` nos bootargs e executa `/sbin/init`. Em produto, costuma ficar somente leitura, com os dados que mudam numa partição separada.
