/* Lesson 30.10: six homes where the internet is slow or drops. */
import Diagnostico from './Diagnostico';
import { NET_CHECKS, NET_FAULTS, netResult } from './casos';

const ORDER = ['par', 'fonte', 'dobra', 'canal', 'conector', 'distante'];
const cases = ORDER.map((id) => NET_FAULTS.find((f) => f.id === id)!);

export default function InternetQueCai() {
  return (
    <Diagnostico
      kicker="Oficina"
      title="Seis casas com a internet ruim"
      lead="Plano de 500 Mb/s por fibra, ONU e roteador separados. Escolha as verificações na ordem que faria na casa do cliente e ache o defeito com o menor número delas."
      item="Casa"
      cases={cases}
      checks={NET_CHECKS}
      result={(i, id) => netResult(cases[i]!, id)}
      options={NET_FAULTS.map((f) => ({ id: f.id, label: f.label }))}
      hint="Ainda não. Separe os trechos: a luz chega bem na ONU? No cabo, a velocidade é a do plano? No Wi-Fi perto do roteador? E longe dele?"
    />
  );
}
