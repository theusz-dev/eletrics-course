/**
 * Lesson 51.9: a guided audit of the course door lock (firmware 1.4.0).
 * Twelve checklist items, each with the evidence the auditor collected;
 * eight are real problems. The student marks each one and gets a report.
 * Pure, tested.
 */

export type Veredito = 'ok' | 'problema';
export type Gravidade = 'alta' | 'media';

export interface Item {
  id: string;
  area: string;
  pergunta: string;
  /** What the auditor ran and what came back. */
  evidencia: string;
  certo: Veredito;
  gravidade?: Gravidade;
  /** Why, in one or two sentences. */
  porque: string;
  /** The fix, when it is a problem. */
  correcao?: string;
  aula: string;
}

export const ITENS: readonly Item[] = [
  {
    id: 'swd',
    area: 'Porta de depuração',
    pergunta: 'A porta de depuração está travada?',
    evidencia: `$ openocd -f sonda.cfg -c "init; dump_image flash.bin 0x08000000 0x80000"
Info : SWD DPIDR 0x2ba01477
dumped 524288 bytes in 6.1s`,
    certo: 'problema',
    gravidade: 'alta',
    porque: 'A sonda leu os 512 KB da flash: a proteção de leitura está no nível 0.',
    correcao:
      'Gravar o nível 1 de proteção de leitura na linha de produção, depois do teste final; considerar o nível 2 no produto.',
    aula: '05-travar-depuracao-e-flash',
  },
  {
    id: 'console',
    area: 'Serial',
    pergunta: 'A serial de produção expõe só o necessário?',
    evidencia: `[boot] fechadura 1.4.0
[boot] console de fabrica: digite FAB
> FAB
FAB> ajuda
dump_config  abrir  apagar_usuarios  gravar_serie`,
    certo: 'problema',
    gravidade: 'alta',
    porque: 'O console de fábrica, sem senha, abre a porta e mostra a configuração.',
    correcao:
      'Compilar o console só na versão de fábrica (#if FABRICA) ou exigir uma autenticação por aparelho; a versão de produção não tem o comando.',
    aula: '01-modelo-de-ameacas',
  },
  {
    id: 'segredos',
    area: 'Segredos no binário',
    pergunta: 'O arquivo de atualização está livre de segredos?',
    evidencia: `$ strings fechadura-1.4.0.bin | grep -iE "key|senha|token"
API_KEY=EXEMPLO-DA-AULA-NAO-E-REAL
senha_suporte=suporte123`,
    certo: 'problema',
    gravidade: 'alta',
    porque:
      'Uma chave de API e uma senha iguais em todos os aparelhos estão no firmware, que qualquer pessoa baixa.',
    correcao:
      'Trocar as duas, tirá-las do código e dar a cada aparelho a sua credencial, gravada na fábrica na área criptografada.',
    aula: '04-guardar-chaves',
  },
  {
    id: 'boot',
    area: 'Boot seguro',
    pergunta: 'O chip só roda firmware assinado?',
    evidencia: `$ espefuse.py summary
SECURE_BOOT_EN (BLOCK0)    Secure boot enable  = False R/W (0b0)
BLOCK_KEY0 (BLOCK4)        Purpose: USER       = 00 00 00 00 ... R/W`,
    certo: 'problema',
    gravidade: 'alta',
    porque: 'O boot seguro não foi habilitado: a ROM roda qualquer bootloader.',
    correcao:
      'Habilitar o boot seguro com o resumo da chave pública nos eFuses, primeiro numa placa de teste, e registrar o procedimento da fábrica.',
    aula: '03-boot-seguro',
  },
  {
    id: 'flash-cripto',
    area: 'Criptografia da flash',
    pergunta: 'Os dados da flash estão cifrados?',
    evidencia: `$ espefuse.py summary
SPI_BOOT_CRYPT_CNT (BLOCK0)  Enables flash encryption = Enable (0b001) R/W
BLOCK_KEY1 (BLOCK5)          Purpose: XTS_AES_128_KEY = ?? ?? ?? ... -/-`,
    certo: 'ok',
    porque:
      'A criptografia está ligada e a chave está num bloco de eFuse com leitura bloqueada (aparece como ??).',
    aula: '04-guardar-chaves',
  },
  {
    id: 'ota',
    area: 'Atualização',
    pergunta: 'A atualização confere a assinatura?',
    evidencia: `bool ota_aceitar(const uint8_t *img, size_t n) {
    return crc32(img, n - 4) == ler_u32(img + n - 4);
}`,
    certo: 'problema',
    gravidade: 'alta',
    porque:
      'Um CRC detecta erro acidental, mas qualquer um calcula o CRC do firmware que quiser mandar.',
    correcao:
      'Assinar as imagens com ECDSA P-256 fora do aparelho e conferir a assinatura com a chave pública antes de marcar a imagem como válida.',
    aula: '06-atualizacao-assinada',
  },
  {
    id: 'rollback',
    area: 'Atualização',
    pergunta: 'Versões antigas são barradas?',
    evidencia: `$ ota_enviar fechadura-1.2.0.bin
OTA: 1.4.0 -> 1.2.0 ... OK, reiniciando`,
    certo: 'problema',
    gravidade: 'media',
    porque:
      'A 1.2.0 tem a falha de Bluetooth corrigida na 1.3.0 e foi aceita: não há contador de segurança.',
    correcao:
      'Pôr um contador de segurança no cabeçalho assinado e um valor mínimo em OTP, que sobe quando sai uma correção de segurança.',
    aula: '06-atualizacao-assinada',
  },
  {
    id: 'tls',
    area: 'Rede',
    pergunta: 'O TLS confere o servidor?',
    evidencia: `esp_mqtt_client_config_t cfg = {
    .broker.address.uri = "mqtts://iot.exemplo.com.br",
    .broker.verification.certificate = ca_raiz_pem,   /* AC da empresa */
    .credentials.authentication.certificate = cert_do_aparelho,
};`,
    certo: 'ok',
    porque:
      'O aparelho confere o servidor pela AC da empresa e usa um certificado próprio (TLS mútuo).',
    aula: '01-modelo-de-ameacas',
  },
  {
    id: 'parser-ble',
    area: 'Código',
    pergunta: 'O tratamento de pacotes BLE confere os tamanhos?',
    evidencia: `void ble_ao_receber(const uint8_t *pct, uint16_t tam) {
    uint8_t buf[20];
    memcpy(buf, pct, tam);      /* tam vem do pacote */
    tratar(buf);
}`,
    certo: 'problema',
    gravidade: 'alta',
    porque: 'O tamanho vem de quem manda o pacote. Um pacote de 200 bytes estoura buf, pelo rádio.',
    correcao: 'Recusar tam > sizeof(buf) antes de copiar e acrescentar um teste com pacote grande.',
    aula: '07-falhas-de-memoria',
  },
  {
    id: 'pin',
    area: 'Código',
    pergunta: 'A conferência do código do teclado é segura?',
    evidencia: `if (memcmp(digitado, pin_salvo, 6) == 0) {
    abrir();
}
/* sem limite de tentativas */`,
    certo: 'problema',
    gravidade: 'media',
    porque:
      'memcmp pode parar no primeiro byte diferente, o que vaza pelo tempo, e sem limite de tentativas dá para testar códigos sem parar.',
    correcao:
      'Comparar em tempo constante e bloquear por um tempo crescente depois de cinco erros.',
    aula: '08-canais-laterais',
  },
  {
    id: 'aleatorio',
    area: 'Criptografia',
    pergunta: 'Os desafios usam números aleatórios de verdade?',
    evidencia: `uint32_t desafio[4];
esp_fill_random(desafio, sizeof(desafio));  /* gerador de hardware, rádio ligado */`,
    certo: 'ok',
    porque:
      'Usa o gerador de números aleatórios do chip, com o rádio ligado, como pede a documentação. Nada de rand().',
    aula: '02-criptografia-para-firmware',
  },
  {
    id: 'compilador',
    area: 'Compilação',
    pergunta: 'O build liga as proteções do compilador?',
    evidencia: `CFLAGS += -Wall -Wextra -Werror -fstack-protector-strong
CFLAGS += -D_FORTIFY_SOURCE=2 -O2`,
    certo: 'ok',
    porque: 'Avisos viram erro e as funções com vetores na pilha ganham canário.',
    aula: '07-falhas-de-memoria',
  },
];

export interface Relatorio {
  respondidos: number;
  certos: number;
  problemasAchados: Item[];
  problemasPerdidos: Item[];
  falsosAlarmes: Item[];
}

export function relatorio(marcas: Readonly<Record<string, Veredito | undefined>>): Relatorio {
  const r: Relatorio = {
    respondidos: 0,
    certos: 0,
    problemasAchados: [],
    problemasPerdidos: [],
    falsosAlarmes: [],
  };
  for (const it of ITENS) {
    const m = marcas[it.id];
    if (m === undefined) {
      if (it.certo === 'problema') r.problemasPerdidos.push(it);
      continue;
    }
    r.respondidos++;
    if (m === it.certo) r.certos++;
    if (it.certo === 'problema' && m === 'problema') r.problemasAchados.push(it);
    if (it.certo === 'problema' && m === 'ok') r.problemasPerdidos.push(it);
    if (it.certo === 'ok' && m === 'problema') r.falsosAlarmes.push(it);
  }
  return r;
}

/** The report as plain text, in the format of the lesson. */
export function relatorioTexto(r: Relatorio): string {
  const linhas = [
    'Relatório de auditoria: fechadura conectada, firmware 1.4.0',
    `Itens verificados: ${r.respondidos} de ${ITENS.length}`,
    '',
    'Problemas encontrados:',
  ];
  const ordem = [...r.problemasAchados].sort((a, b) =>
    a.gravidade === b.gravidade ? 0 : a.gravidade === 'alta' ? -1 : 1,
  );
  ordem.forEach((it, i) => {
    linhas.push(
      `${i + 1}. [${it.gravidade === 'alta' ? 'ALTA' : 'MÉDIA'}] ${it.area}: ${it.porque}`,
    );
    linhas.push(`   Correção: ${it.correcao}`);
  });
  if (ordem.length === 0) linhas.push('(nenhum ainda)');
  return linhas.join('\n');
}
