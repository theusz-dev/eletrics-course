/**
 * The part of the 3D kit pictured on each module's card (its poster), so the
 * course map shows the objects the student will handle.
 */
import { getPoster } from '../../three/catalog';

const MODULE_PART: Record<string, string> = {
  'm00-comece-aqui': 'multimeter',
  'm01-eletricidade-do-zero': 'battery-9v',
  'm02-circuitos-cc': 'lamp-incandescent',
  'm03-medicoes': 'oscilloscope',
  'm04-passivos': 'electrolytic-capacitor',
  'm05-magnetismo': 'solenoid',
  'm06-corrente-alternada': 'ac-generator',
  'm07-instalacoes': 'distribution-board',
  'm08-motores': 'induction-motor',
  'm09-semicondutores': 'transistor-to220',
  'm10-fontes': 'linear-psu-board',
  'm11-digital': 'seven-segment',
  'm12-microcontroladores': 'dev-board',
  'm13-sem-fio': 'remote-control-433',
  'm14-placas': 'soldering-iron',
  'm15-diagnostico': 'clamp-meter',
  'm16-portao': 'gate-control-board',
  'm17-projetos': 'ceiling-fan',
};

const TRACK_PART: Record<string, string> = {
  'portao-eletronico': 'sliding-gate',
};

export const moduleArt = (id: string) => getPoster(MODULE_PART[id] ?? '');
export const trackArt = (id: string) => getPoster(TRACK_PART[id] ?? '');
