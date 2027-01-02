/**
 * Lesson 44.1: four everyday firmware chores and the short Python script that
 * does each one. The output of every script is computed here from the same
 * data the script reads, so what the widget prints is what Python would
 * print. Pure; tested in m44.test.ts.
 */
import { placaNova, tratarLinha } from '../m37/parser';

/** A small excerpt of a temperature log sent by a board over serial. */
export const LOG = [
  '08:00 T=21.4',
  '09:00 T=22.9',
  '10:00 T=24.8',
  '11:00 T=27.1',
  '12:00 T=29.6',
  '13:00 T=31.2',
  '14:00 T=31.8',
  '15:00 T=30.5',
  '16:00 T=28.3',
  'ERRO sensor',
  '17:00 T=26.0',
  '18:00 T=24.1',
];

export function analisarLog(linhas: readonly string[]) {
  const leituras: { hora: string; t: number }[] = [];
  let ignoradas = 0;
  for (const l of linhas) {
    const m = /^(\d\d:\d\d) T=(-?\d+(?:\.\d+)?)$/.exec(l);
    if (m) leituras.push({ hora: m[1]!, t: Number(m[2]) });
    else ignoradas++;
  }
  const max = leituras.reduce((a, b) => (b.t > a.t ? b : a));
  const media = leituras.reduce((a, b) => a + b.t, 0) / leituras.length;
  return { max, media, n: leituras.length, ignoradas };
}

/** The 16-point sine table (0 to 1000) of the PWM example. */
export function tabelaSeno(n = 16, topo = 1000): number[] {
  return Array.from({ length: n }, (_, i) =>
    Math.round((topo / 2) * (1 + Math.sin((2 * Math.PI * i) / n))),
  );
}

/** Bytes of a memory dump: 12-bit ADC readings as little-endian uint16. */
export const DUMP = '1a 05 2c 05 41 05 38 05 ff 0f 31 05';

export function converterDump(hex: string, vref = 3300): { bruto: number; mv: number }[] {
  const b = hex.split(/\s+/).map((x) => parseInt(x, 16));
  const out: { bruto: number; mv: number }[] = [];
  for (let i = 0; i + 1 < b.length; i += 2) {
    const bruto = b[i]! | (b[i + 1]! << 8);
    out.push({ bruto, mv: Math.round((bruto * vref) / 4095) });
  }
  return out;
}

export interface Tarefa {
  id: string;
  titulo: string;
  /** How it is done without a script, and how long it takes. */
  aMao: string;
  script: string;
  saida: () => string[];
}

export const TAREFAS: Tarefa[] = [
  {
    id: 'log',
    titulo: 'Achar o pico num log de temperatura',
    aMao: 'Abrir o arquivo, rolar as 1.440 linhas do dia e anotar o maior valor. Uns 20 minutos, com chance de erro.',
    script: `maior = None
soma, n = 0.0, 0
with open("log.txt") as f:
    for linha in f:
        linha = linha.strip()
        if " T=" not in linha:
            continue                  # pula linhas de erro
        hora, valor = linha.split(" T=")
        t = float(valor)
        soma, n = soma + t, n + 1
        if maior is None or t > maior[1]:
            maior = (hora, t)

print(f"{n} leituras, media {soma / n:.1f} C")
print(f"pico de {maior[1]} C as {maior[0]}")`,
    saida: () => {
      const r = analisarLog(LOG);
      return [
        `${r.n} leituras, media ${r.media.toFixed(1)} C`,
        `pico de ${r.max.t} C as ${r.max.hora}`,
      ];
    },
  },
  {
    id: 'tabela',
    titulo: 'Gerar uma tabela de seno para o firmware',
    aMao: 'Calcular 16 senos na calculadora e digitar cada número no código C. Errar um dígito vira um "degrau" no sinal.',
    script: `import math

N, TOPO = 16, 1000
valores = [round(TOPO / 2 * (1 + math.sin(2 * math.pi * i / N)))
           for i in range(N)]

print(f"static const uint16_t seno[{N}] = {{")
print("    " + ", ".join(str(v) for v in valores))
print("};")`,
    saida: () => {
      const v = tabelaSeno();
      return [`static const uint16_t seno[${v.length}] = {`, `    ${v.join(', ')}`, '};'];
    },
  },
  {
    id: 'canais',
    titulo: 'Testar os 4 canais depois de cada gravação',
    aMao: 'Abrir o terminal serial, digitar LIGA 1, conferir, DESLIGA 1, conferir, e repetir para os quatro canais. Em toda versão nova.',
    script: `import serial

with serial.Serial("/dev/ttyACM0", 115200, timeout=1) as s:
    for canal in range(1, 5):
        s.write(f"LIGA {canal}\\n".encode())
        resposta = s.readline().decode().strip()
        print(f"canal {canal}: {resposta}")
    s.write(b"STATUS\\n")
    print(s.readline().decode().strip())`,
    saida: () => {
      let p = placaNova();
      const out: string[] = [];
      for (let c = 1; c <= 4; c++) {
        const r = tratarLinha(`LIGA ${c}`, p, 'nenhum');
        p = r.placa;
        out.push(`canal ${c}: ${r.linhas[0]!.text}`);
      }
      out.push(tratarLinha('STATUS', p, 'nenhum').linhas[0]!.text);
      return out;
    },
  },
  {
    id: 'dump',
    titulo: 'Transformar um dump de memória em tensões',
    aMao: 'Juntar cada par de bytes de cabeça para baixo, converter de hexadecimal e fazer a regra de três com 3.300 mV. Um número por vez.',
    script: `import struct

dump = bytes.fromhex("${DUMP}")
for (bruto,) in struct.iter_unpack("<H", dump):
    mv = round(bruto * 3300 / 4095)
    print(f"{bruto:5d} -> {mv} mV")`,
    saida: () => converterDump(DUMP).map((r) => `${String(r.bruto).padStart(5)} -> ${r.mv} mV`),
  },
];
