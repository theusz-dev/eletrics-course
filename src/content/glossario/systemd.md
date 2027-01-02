---
termo: "systemd"
resumo: "O init mais comum do Linux: primeiro processo do sistema, sobe e vigia os serviços na ordem das dependências e guarda os logs no journal."
relacionados: [sistema-de-arquivos-raiz, watchdog]
aula: m47-linux-embarcado/09-servicos-e-atualizacao
---
Cada serviço é descrito por um arquivo de unidade (`.service`) com o que rodar, depois de quê e o que fazer se falhar. `systemctl` controla os serviços e `journalctl` lê os logs.
