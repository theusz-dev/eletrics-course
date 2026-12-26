/* Lesson 30.5: six devices that cannot reach the internet, or can. */
import Diagnostico from './Diagnostico';
import { CASES, check, CHECKS } from './enderecos';

/** Device number → case, so the numbers do not give the answer away. */
const ORDER = ['gateway', 'apipa', 'dns', 'ok', 'conflito', 'outra-rede'];
const cases = ORDER.map((id) => CASES.find((c) => c.id === id)!);

export default function RedeDeCasa() {
  return (
    <Diagnostico
      kicker="Rede de casa"
      title="Seis aparelhos e um roteador"
      lead="O roteador é o 192.168.0.1, entrega endereços de 192.168.0.100 a 192.168.0.199 e a impressora tem o 192.168.0.120 fixo. Use as verificações para descobrir o que há com cada aparelho."
      item="Aparelho"
      cases={cases}
      checks={CHECKS}
      result={(i, id) => check(cases[i]!.config, id as (typeof CHECKS)[number]['id'])}
      options={CASES.map((c) => ({ id: c.id, label: c.label }))}
      hint="Ainda não. Vá de perto para longe: o endereço é desta rede? O roteador responde? Um endereço da internet responde? E um nome?"
    />
  );
}
