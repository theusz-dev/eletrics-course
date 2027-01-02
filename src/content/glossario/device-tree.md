---
termo: "Device tree"
resumo: "Arquivo que descreve o hardware da placa para o kernel: que periféricos existem, em que endereço, em que pinos e com que driver."
sinonimos: ["árvore de dispositivos", "DTS", "DTB"]
relacionados: [kernel, u-boot]
aula: m47-linux-embarcado/06-device-tree
---
Escrito como texto (`.dts` e `.dtsi`) e compilado para um binário (`.dtb`) que o bootloader entrega ao kernel. A propriedade `compatible` de cada nó é o que liga o hardware ao driver certo. O Zephyr usa a mesma ideia.
