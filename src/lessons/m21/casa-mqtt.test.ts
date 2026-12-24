import { describe, expect, it } from 'vitest';
import {
  TOPICS,
  command,
  createHouse,
  motion,
  plug,
  setAppFilter,
  setOptions,
  unplug,
} from './casa-mqtt';

describe('the MQTT house of lesson 21.2', () => {
  it('presence turns the lamp on through the automation and the phone sees it', () => {
    const h = motion(createHouse());
    expect(h.lamp).toBe(true);
    expect(h.phone[TOPICS.state]).toBe('ON');
    expect(h.log.map((l) => l.message.topic)).toEqual([
      TOPICS.state,
      TOPICS.command,
      TOPICS.presence,
    ]);
  });

  it('a phone that reconnects learns the state only if it is retained', () => {
    const on = command(createHouse(), 'ON');
    expect(plug(unplug(on, 'app'), 'app').phone[TOPICS.state]).toBe('ON');
    const off = command(createHouse({ retain: false, qos: 0, persistent: false }), 'ON');
    expect(plug(unplug(off, 'app'), 'app').phone[TOPICS.state]).toBeUndefined();
  });

  it('a command to an unplugged lamp is lost, unless QoS 1 and persistent session', () => {
    expect(plug(command(unplug(createHouse(), 'lampada'), 'ON'), 'lampada').lamp).toBe(false);
    const kept = setOptions(createHouse(), { qos: 1, persistent: true });
    expect(plug(command(unplug(kept, 'lampada'), 'ON'), 'lampada').lamp).toBe(true);
  });

  it('pulling the sensor plug publishes its last will', () => {
    const h = unplug(createHouse(), 'sensor');
    expect(h.phone[TOPICS.sensorStatus]).toBe('offline');
    expect(motion(h).lamp).toBe(false);
  });

  it('the phone only gets what its filter takes', () => {
    const h = motion(setAppFilter(createHouse(), 'casa/+/presenca'));
    expect(Object.keys(h.phone)).toEqual([TOPICS.presence]);
  });
});
