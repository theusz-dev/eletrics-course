/**
 * Lesson 44.2: a Python script (pyserial) talking to the command parser of
 * lesson 37.11, on a timeline in milliseconds. The board answers each command
 * after it finishes the previous one; `readline()` waits up to the timeout.
 * Four scenarios show the classic failures: the script that hangs forever,
 * the answer that arrives late and desynchronizes everything, the board that
 * stops answering and the cable that is pulled. Pure; tested in m44.test.ts.
 */
import { placaNova, tratarLinha, type Placa } from '../m37/parser';

/** Timeout of `serial.Serial(..., timeout=...)` in ms; null is `timeout=None`. */
export type Timeout = null | 100 | 1000;
export type Cenario = 'normal' | 'lenta' | 'muda' | 'desconecta';

export const CENARIOS: { id: Cenario; nome: string; descricao: string }[] = [
  { id: 'normal', nome: 'Placa normal', descricao: 'Responde cada comando em 5 ms.' },
  {
    id: 'lenta',
    nome: 'STATUS demorado',
    descricao: 'O STATUS lê os sensores antes de responder e leva 150 ms.',
  },
  {
    id: 'muda',
    nome: 'Placa travada',
    descricao: 'Depois do segundo comando, o firmware trava e não responde mais nada.',
  },
  {
    id: 'desconecta',
    nome: 'Cabo puxado',
    descricao: 'Depois do segundo comando, o cabo USB sai por 2 s e volta.',
  },
];

export const TIMEOUTS: { valor: Timeout; rotulo: string }[] = [
  { valor: null, rotulo: 'None (espera para sempre)' },
  { valor: 100, rotulo: '0.1 (100 ms)' },
  { valor: 1000, rotulo: '1.0 (1 s)' },
];

export const COMANDOS_PADRAO = ['LIGA 1', 'STATUS', 'PWM 1 75', 'LIGA 2', 'STATUS'];

const RESPOSTA_MS = 5;
const STATUS_LENTO_MS = 150;
const SEM_CABO_MS = 2000;
const TENTATIVAS = 3;
/** The simulation gives up on `timeout=None` after this, and calls it hung. */
const PARA_SEMPRE_MS = 10_000;

export type Resultado = 'certo' | 'dessincronizado' | 'vazio' | 'travado' | 'excecao' | 'desistiu';

export interface Evento {
  t: number;
  kind: 'in' | 'out' | 'err' | 'sys';
  text: string;
}

export interface Execucao {
  eventos: Evento[];
  /** What the script printed for each command, in order. */
  respostas: string[];
  /** What the reference board answers to the same commands. */
  esperadas: string[];
  resultado: Resultado;
  duracaoMs: number;
}

/** What the board answers to each command, with no timing problem at all. */
export function respostasEsperadas(comandos: readonly string[]): string[] {
  let p: Placa = placaNova();
  return comandos.map((c) => {
    const s = tratarLinha(c, p, 'nenhum');
    p = s.placa;
    return s.linhas.map((l) => l.text).join(' | ');
  });
}

/** Does `linha` look like an answer to `comando`? Used by the robust script. */
export function combina(comando: string, linha: string): boolean {
  const cmd = comando.trim().split(/\s+/)[0]?.toUpperCase() ?? '';
  if (linha.startsWith('ERRO')) return true;
  if (cmd === 'STATUS') return linha.startsWith('C1=');
  if (cmd === 'AJUDA') return linha.startsWith('LIGA n');
  return linha === 'OK';
}

interface Linha {
  chega: number;
  texto: string;
}

/** Runs the script. `robusto` is the second version of the lesson. */
export function rodar(
  comandos: readonly string[],
  timeout: Timeout,
  cenario: Cenario,
  robusto: boolean,
): Execucao {
  const eventos: Evento[] = [];
  const respostas: string[] = [];
  const esperadas = respostasEsperadas(comandos);
  let t = 0;
  let placa = placaNova();
  let livre = 0; // the board is busy until this time
  let fila: Linha[] = []; // lines on their way to the computer, by arrival time
  let enviados = 0;
  /** The cable is out in [cabo.sai, cabo.volta). */
  let cabo: { sai: number; volta: number } | undefined;
  let resultado: Resultado | undefined;

  const log = (kind: Evento['kind'], text: string) => eventos.push({ t, kind, text });

  const escrever = (cmd: string) => {
    log('in', `TX ${cmd}\\n`);
    enviados++;
    if (cenario === 'muda' && enviados > 2) return; // firmware hung: reads nothing
    const s = tratarLinha(cmd, placa, 'nenhum');
    placa = s.placa;
    const inicio = Math.max(t, livre);
    const gasto =
      cenario === 'lenta' && cmd.trim().toUpperCase() === 'STATUS' ? STATUS_LENTO_MS : RESPOSTA_MS;
    livre = inicio + gasto;
    for (const l of s.linhas) fila.push({ chega: livre, texto: l.text });
    fila.sort((a, b) => a.chega - b.chega);
  };

  /** `s.readline()`: the first line to arrive before the timeout, or ''. */
  const readline = (): string | 'travou' => {
    const limite = timeout === null ? t + PARA_SEMPRE_MS : t + timeout;
    const l = fila[0];
    if (l && l.chega <= limite) {
      fila.shift();
      t = Math.max(t, l.chega);
      log('out', `RX ${l.texto}`);
      return l.texto;
    }
    if (timeout === null) {
      t = limite;
      return 'travou';
    }
    t = limite;
    log('sys', `readline() devolveu '' depois de ${timeout} ms`);
    return '';
  };

  const caboFora = () => cabo !== undefined && t >= cabo.sai && t < cabo.volta;

  log('sys', `Porta aberta, timeout=${timeout === null ? 'None' : timeout / 1000}`);

  comandos: for (let i = 0; i < comandos.length; i++) {
    const cmd = comandos[i]!;
    if (cenario === 'desconecta' && i === 2 && !cabo) {
      cabo = { sai: t, volta: t + SEM_CABO_MS };
      fila = [];
      log('err', '[cabo USB desconectado]');
    }

    if (!robusto) {
      if (caboFora()) {
        log('err', 'serial.SerialException: write failed: [Errno 5] Input/output error');
        resultado = 'excecao';
        break;
      }
      escrever(cmd);
      const r = readline();
      if (r === 'travou') {
        log('err', 'O script continua parado no readline(), esperando uma linha que não vem.');
        resultado = 'travado';
        break;
      }
      respostas.push(r);
      log('sys', `print: ${cmd} -> '${r}'`);
      continue;
    }

    // Robust version: reconnect, clear the input, validate, retry.
    while (caboFora()) {
      log('err', 'SerialException: porta sumiu; tentando reabrir em 500 ms');
      t += 500;
      if (!caboFora()) {
        placa = placaNova(); // the board rebooted when the USB power came back
        livre = t;
        log('sys', 'Porta reaberta (a placa reiniciou)');
      }
    }
    for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
      const descartadas = fila.filter((l) => l.chega <= t).length;
      fila = fila.filter((l) => l.chega > t);
      if (descartadas)
        log('sys', `reset_input_buffer() jogou fora ${descartadas} linha(s) atrasada(s)`);
      escrever(cmd);
      for (;;) {
        const r = readline();
        if (r === 'travou') {
          log(
            'err',
            'Com timeout=None, nem a versão robusta sai do readline(): ela depende do tempo limite.',
          );
          resultado = 'travado';
          break comandos;
        }
        if (r === '') break;
        if (combina(cmd, r)) {
          respostas.push(r);
          log('sys', `print: ${cmd} -> '${r}'`);
          continue comandos;
        }
        log('sys', `'${r}' não é resposta de ${cmd}: descartada`);
      }
      if (tentativa < TENTATIVAS) log('sys', `Sem resposta válida; tentativa ${tentativa + 1}`);
    }
    log('err', `PlacaNaoResponde: ${cmd} sem resposta em ${TENTATIVAS} tentativas`);
    resultado = 'desistiu';
    break;
  }

  if (!resultado) {
    const iguais = respostas.every((r, k) => r === esperadas[k]);
    if (iguais) resultado = 'certo';
    else if (respostas.some((r) => r === '')) {
      // empty answers and answers shifted by one: which one dominates?
      resultado = respostas.some((r, k) => r !== '' && r !== esperadas[k])
        ? 'dessincronizado'
        : 'vazio';
    } else resultado = 'dessincronizado';
  }
  return { eventos, respostas, esperadas, resultado, duracaoMs: t };
}

/** The first version of the script, as shown in the lesson. */
export const scriptSimples = (t: string) => `import serial

COMANDOS = ["LIGA 1", "STATUS", "PWM 1 75", "LIGA 2", "STATUS"]

with serial.Serial("/dev/ttyACM0", 115200, timeout=${t}) as s:
    for cmd in COMANDOS:
        s.write((cmd + "\\n").encode("ascii"))
        resposta = s.readline().decode("ascii").strip()
        print(cmd, "->", repr(resposta))`;

/** The robust version: validate, clear old lines, retry, reconnect. */
export const scriptRobusto = (t: string) => `import time
import serial

COMANDOS = ["LIGA 1", "STATUS", "PWM 1 75", "LIGA 2", "STATUS"]

class PlacaNaoResponde(Exception):
    pass

def parece_resposta(cmd, linha):
    if linha.startswith("ERRO"):
        return True
    if cmd.startswith("STATUS"):
        return linha.startswith("C1=")
    return linha == "OK"

def enviar(s, cmd, tentativas=3):
    for _ in range(tentativas):
        s.reset_input_buffer()            # joga fora respostas atrasadas
        s.write((cmd + "\\n").encode("ascii"))
        while True:
            linha = s.readline().decode("ascii", "replace").strip()
            if linha == "":
                break                     # tempo esgotado: tenta de novo
            if parece_resposta(cmd, linha):
                return linha
    raise PlacaNaoResponde(cmd)

def abrir(porta):
    while True:
        try:
            return serial.Serial(porta, 115200, timeout=${t})
        except serial.SerialException:
            time.sleep(0.5)               # a porta ainda não voltou

s = abrir("/dev/ttyACM0")
for cmd in COMANDOS:
    while True:
        try:
            print(cmd, "->", repr(enviar(s, cmd)))
            break
        except serial.SerialException:
            s.close()
            s = abrir("/dev/ttyACM0")     # cabo voltou: reabre e repete`;
