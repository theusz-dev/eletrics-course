/**
 * Lesson 43.4: a fleet of devices publishing to one broker for an hour while
 * the network drops packets, the broker restarts and the backend goes away
 * for a while. Counts what reaches the backend under each QoS and session
 * choice. Deterministic (seeded PRNG).
 */
import { mulberry32 } from './wifi';

export interface MqttScenario {
  devices: number;
  minutes: number;
  /** Chance that one packet (PUBLISH or PUBACK) is lost, 0..1. */
  loss: number;
  qos: 0 | 1;
  /** Device keeps unacknowledged messages while the broker is away. */
  offlineQueue: boolean;
  /** The backend subscribes with a persistent session (clean start off). */
  persistentBackend: boolean;
  brokerDown: readonly [number, number];
  backendDown: readonly [number, number];
}

export interface MqttResult {
  sent: number;
  delivered: number;
  lost: number;
  duplicates: number;
  retries: number;
}

export const MQTT_DEFAULT: MqttScenario = {
  devices: 100,
  minutes: 60,
  loss: 0.05,
  qos: 0,
  offlineQueue: false,
  persistentBackend: false,
  brokerDown: [30, 33],
  backendDown: [45, 48],
};

const inWindow = (m: number, w: readonly [number, number]) => m >= w[0] && m < w[1];

export function simulateMqtt(s: MqttScenario): MqttResult {
  const rnd = mulberry32(42);
  let delivered = 0;
  let duplicates = 0;
  let retries = 0;
  const sent = s.devices * s.minutes;
  for (let d = 0; d < s.devices; d++) {
    for (let m = 0; m < s.minutes; m++) {
      // a message created at minute m; with QoS 1 it is retried until acked
      let t = m;
      let got = 0;
      let done = false;
      let tries = 0;
      while (!done && t < s.minutes + 10) {
        tries++;
        if (inWindow(t, s.brokerDown)) {
          if (s.qos === 1 && s.offlineQueue) {
            t = s.brokerDown[1];
            continue;
          }
          break;
        }
        const arrived = rnd() >= s.loss;
        if (arrived) {
          // broker has it; does the backend get it?
          const backendAway = inWindow(t, s.backendDown);
          if (!backendAway || (s.persistentBackend && s.qos === 1)) got++;
        }
        if (s.qos === 0) break;
        const acked = arrived && rnd() >= s.loss;
        if (acked) done = true;
        else t += 0.5; // retry after the ack timeout, with the DUP flag
      }
      retries += tries - 1;
      if (got > 0) delivered++;
      if (got > 1) duplicates += got - 1;
    }
  }
  return { sent, delivered, lost: sent - delivered, duplicates, retries };
}

/** How long the app takes to learn that a device died. */
export function offlineDetection(keepAliveS: number, lastWill: boolean): number | null {
  return lastWill ? Math.round(keepAliveS * 1.5) : null;
}
