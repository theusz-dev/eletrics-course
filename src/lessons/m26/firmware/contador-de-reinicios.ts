/**
 * Firmware of lesson 26.7: blinks a heartbeat LED on D13 and counts how many
 * times the chip started. The count lives in EEPROM (`persist`), so a reset
 * caused by the supply dipping below the chip's limit shows up as one more
 * restart, as a robot that "reboots by itself" when its motors start.
 */
import { defineFirmware } from '../../../engine/firmware';
import { VCC_5V } from '../../m12/arduino';

interface State {
  restarts: number;
  next: number;
  led: boolean;
}

export default defineFirmware<State>({
  id: 'm26/contador-de-reinicios',
  title: 'Contador de reinícios',
  description:
    'Pisca o LED do pino D13 duas vezes por segundo e guarda na memória EEPROM quantas vezes o microcontrolador reiniciou desde que foi gravado.',
  period: 0.001,
  vcc: VCC_5V,
  pins: [{ name: 'D13', kind: 'digital-out', label: 'LED de "estou vivo" (pino D13)' }],
  readouts: {
    reinicios: { label: 'Reinícios contados na EEPROM' },
    ligadoHa: { label: 'Ligado sem reiniciar há', unit: 's' },
  },
  init: (memory) => {
    const before = (memory as { restarts?: number } | undefined)?.restarts;
    return { restarts: before === undefined ? 0 : before + 1, next: 0.25, led: true };
  },
  persist: (state) => ({ restarts: state.restarts }),
  step(state, { t }) {
    let { next, led } = state;
    if (t >= next - 1e-9) {
      led = !led;
      next += 0.25;
    }
    return {
      state: { ...state, next, led },
      pins: { D13: led },
      readouts: { reinicios: state.restarts, ligadoHa: t },
      events: [],
    };
  },
});
