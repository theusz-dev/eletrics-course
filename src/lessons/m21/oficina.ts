/**
 * Lesson 21.9: the design choices of a whole house and the tests it has to
 * pass. Reuses the house of lesson 21.1.
 */
import { CASA_NORMAL, testar, type Casa } from './casa';

export interface Projeto {
  /** Automation runs on a hub at home, not on a cloud service. */
  centralLocal: boolean;
  /** Wall switches keep working by themselves. */
  interruptores: boolean;
  nobreak: boolean;
  /** Door with a mechanical way out. */
  saidaMecanica: boolean;
  /** Broker with password and no port open to the internet. */
  brokerProtegido: boolean;
}

export const PROJETO_INICIAL: Projeto = {
  centralLocal: false,
  interruptores: false,
  nobreak: false,
  saidaMecanica: false,
  brokerProtegido: false,
};

export interface Teste {
  id: string;
  descricao: string;
  passa: (p: Projeto) => boolean;
}

const casa = (mudanca: Partial<Casa>, p: Projeto): Casa => ({
  ...CASA_NORMAL,
  nobreak: p.nobreak,
  ...mudanca,
});

export const TESTES: Teste[] = [
  {
    id: 'sem-internet',
    descricao: 'Sem internet, a luz ainda acende sozinha com presença',
    passa: (p) => p.centralLocal && testar(casa({ internet: false }, p), 'presenca').ok,
  },
  {
    id: 'central-parada',
    descricao: 'Com a central parada, o interruptor ainda acende a luz',
    passa: (p) => p.interruptores && testar(casa({ central: false }, p), 'interruptor').ok,
  },
  {
    id: 'sem-energia',
    descricao: 'Sem energia, o aviso do alarme ainda chega ao celular',
    passa: (p) => testar(casa({ energia: false }, p), 'aviso').ok,
  },
  {
    id: 'porta',
    descricao: 'Com a fechadura com defeito, dá para sair de casa',
    passa: (p) => p.saidaMecanica,
  },
  {
    id: 'invasor',
    descricao: 'Alguém na internet não consegue mandar comandos à casa',
    passa: (p) => p.brokerProtegido,
  },
];
