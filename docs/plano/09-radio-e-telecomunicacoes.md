# Rádio e telecomunicações (M28)

Plano de dezembro de 2026, no mesmo formato das trilhas de `06-especializacoes.md`. Os ids do módulo e das aulas estão em `src/course/curriculum.ts`.

A trilha soma 10 aulas num módulo próprio (M28). No fim, a pessoa entende como rádio AM, FM, TV digital e celular levam som e dados pelo ar, monta um rádio de galena e um receptor AM com amplificador, instala uma antena de TV com o cabo certo e estima se um enlace de rádio vai funcionar.

Base que já existe, e que o M28 não repete: ondas, espectro e comprimento de onda (13.1), antena de ¼ de onda, decibéis e alcance do controle de portão (13.2), OOK e controles remotos (13.3), infravermelho, Bluetooth e Wi-Fi (13.4), ressonância (06.6), diodo (09.2), transistor como amplificador (09.7) e som como sinal (23.1).

| # | Aula | Conteúdo | Simulação e 3D |
|---|---|---|---|
| 28.1 | Do som à onda de rádio | Por que não mandar o áudio direto, portadora, cadeia transmissor-canal-receptor, canais e faixas no Brasil, Anatel | Régua de faixas com canal, quantidade de canais e antena; onda eletromagnética em 3D |
| 28.2 | Modulação AM | Envelope, índice de modulação, bandas laterais, largura de banda, potência, sobremodulação | Transmissor AM no tempo e no espectro |
| 28.3 | Modulação FM | Desvio, índice β, raias de Bessel, regra de Carson, imunidade ao chiado, estéreo e RDS | Transmissor FM no tempo e no espectro |
| 28.4 | O circuito sintonizado | LC paralelo, f₀, fator de qualidade, seletividade, capacitor variável e antena de ferrite | Varredura em frequência com capacitor variável e acoplamento; capacitor variável e antena de ferrite em 3D |
| 28.5 | O rádio de galena | Antena e terra, sintonia, detector de envelope, diodo de germânio, fone de cristal | Rádio de galena com três estações reais, em 20 ns por passo; rádio montado em 3D |
| 28.6 | O receptor super-heteródino (A) | Misturador, oscilador local, FI de 455 kHz e 10,7 MHz, frequência imagem, CAG | Dial com estações, oscilador, imagem e Q do pré-seletor |
| 28.7 | Antenas de TV e cabos coaxiais | Dipolo, yagi, polarização, impedância característica, ROE, atenuação, conectores, divisores, amplificador | Do telhado à TV em dBµV; antena yagi em 3D |
| 28.8 | Propagação e alcance | Onda de superfície, ionosfera, visada, horizonte de rádio, perda no espaço livre, zona de Fresnel, margem | Perfil do enlace com rádio comunicador, LoRa e Wi-Fi |
| 28.9 | Rádio digital, TV e celular | ASK, FSK, PSK e QAM, constelação, relação sinal-ruído, correção de erros, OFDM, ISDB-Tb, células e ERBs | Constelação com ruído e taxa de erro |
| 28.10 | Oficina: montar e consertar um receptor AM | Montagem passo a passo, ajuste, defeitos comuns e diagnóstico seguindo o sinal | Oficina guiada, amplificador do receptor e sete rádios com defeito |

Peças novas: o dispositivo `rf-source` do motor de simulação (portadora, AM, FM ou três estações de ondas médias, atrás da resistência da antena) com o símbolo, e quatro peças 3D: capacitor variável, antena de ferrite, rádio de galena montado e antena yagi de UHF.

## Arquivos

- `src/content/modulos/m28-radio-e-telecomunicacoes.yaml` e `src/content/trilhas/radio-e-telecomunicacoes.yaml` (`grupo: aprofundar`, `ordem: 15`).
- Aulas em `src/content/aulas/m28-radio-e-telecomunicacoes/` e o que elas usam em `src/lessons/m28/`.
- Dispositivo `rf-source` em `src/engine/devices/` e o símbolo em `src/circuit/symbols/`.
- Peças 3D novas em `src/three/parts/`.

## Simulação em frequência real

O rádio de galena roda com as portadoras de verdade (640, 1.000 e 1.400 kHz) e passo de 20 ns: 1 ms de rádio são 50.000 passos, perto de um quarto de segundo de processamento num computador comum. A simulação anda a 1/1.000 do tempo real e para em 8 ms, o bastante para ver vários ciclos do áudio no osciloscópio.

## Limites de segurança e legais

| Assunto | O curso ensina | O curso não ensina |
|---|---|---|
| Transmissores | Como funcionam, por que precisam de licença e de homologação da Anatel | Montar transmissor de rádio ou TV, "rádio pirata", amplificar rádios de uso livre |
| Bloqueadores e interferência | Por que interferência é proibida e como achar a fonte de ruído na própria casa | Montar ou usar bloqueador de sinal |
| Antena no telhado | Distância da rede elétrica aérea, trabalho em altura com outra pessoa e equipamento, aterramento do mastro, desligar a antena em tempestade | Subir em torre ou poste, mexer perto da rede da distribuidora |
| Rádio de galena com antena longa | Antena isolada, longe de fios de energia, terra em haste ou cano metálico enterrado, desconectar em tempestade | Usar o terra ou o neutro da tomada como terra do rádio |

Todas as aulas usam `seguranca: nenhum` ou `baixa-tensao`. A antena externa e a antena longa do rádio de galena levam um aviso próprio. Valores de peças e de sinais aparecem como típicos, sem marca nem número de modelo de fabricante (números genéricos JEDEC, como 1N34A, podem ser citados).
