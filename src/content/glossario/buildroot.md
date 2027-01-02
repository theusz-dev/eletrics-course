---
termo: "Buildroot"
resumo: "Ferramenta que gera, a partir de uma configuração, a toolchain cruzada, o bootloader, o kernel e o sistema de arquivos de uma placa Linux."
relacionados: [yocto, sysroot, sistema-de-arquivos-raiz]
aula: m47-linux-embarcado/04-buildroot
---
Configurado com `make menuconfig`, como o kernel, e guardado num arquivo `defconfig`. É mais simples que o Yocto e gera imagens pequenas; cada mudança de configuração pede uma recompilação.
