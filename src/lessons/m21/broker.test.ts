import { describe, expect, it } from 'vitest';
import { connect, disconnect, emptyBroker, matches, publish, subscribe, type Qos } from './broker';

const msg = (topic: string, payload: string, qos: Qos = 0, retain = false) => ({
  topic,
  payload,
  qos,
  retain,
});

describe('topic filters', () => {
  it('+ takes one level and # takes the rest', () => {
    expect(matches('casa/+/presenca', 'casa/sala/presenca')).toBe(true);
    expect(matches('casa/+/presenca', 'casa/sala/lampada/estado')).toBe(false);
    expect(matches('casa/#', 'casa/sala/lampada/estado')).toBe(true);
    expect(matches('casa/#', 'casa')).toBe(true);
    expect(matches('casa/sala', 'casa/Sala')).toBe(false);
    expect(matches('#', '$SYS/broker/uptime')).toBe(false);
  });
});

describe('broker', () => {
  it('delivers only to subscribers, at the lower QoS', () => {
    const b = emptyBroker();
    connect(b, 'app', { subs: [{ filter: 'casa/#', qos: 0 }] });
    connect(b, 'outro');
    const out = publish(b, msg('casa/sala/presenca', 'on', 1));
    expect(out).toEqual([{ to: 'app', message: msg('casa/sala/presenca', 'on', 0) }]);
  });

  it('keeps a retained message for whoever subscribes later, until an empty one erases it', () => {
    const b = emptyBroker();
    publish(b, msg('casa/sala/lampada', 'ON', 0, true));
    expect(connect(b, 'app', { subs: [{ filter: 'casa/#', qos: 0 }] })[0]!.message.retain).toBe(
      true,
    );
    publish(b, msg('casa/sala/lampada', '', 0, true));
    expect(connect(b, 'novo', { subs: [{ filter: 'casa/#', qos: 0 }] })).toEqual([]);
  });

  it('queues QoS 1 messages for a persistent session only', () => {
    const b = emptyBroker();
    const subs = [{ filter: 'casa/cmd', qos: 1 as Qos }];
    connect(b, 'p', { subs, persistent: true });
    connect(b, 'c', { subs });
    disconnect(b, 'p', false);
    disconnect(b, 'c', false);
    publish(b, msg('casa/cmd', 'q1', 1));
    publish(b, msg('casa/cmd', 'q0', 0));
    expect(connect(b, 'p', { persistent: true }).map((d) => d.message.payload)).toEqual(['q1']);
    expect(connect(b, 'c', { subs })).toEqual([]);
  });

  it('publishes the will only when a client drops without saying goodbye', () => {
    const b = emptyBroker();
    connect(b, 'app', { subs: [{ filter: 'casa/#', qos: 0 }] });
    const will = msg('casa/sensor/status', 'offline', 0, true);
    connect(b, 'sensor', { will });
    expect(disconnect(b, 'sensor', true)).toEqual([]);
    connect(b, 'sensor', { will });
    expect(disconnect(b, 'sensor', false).map((d) => d.message.payload)).toEqual(['offline']);
  });

  it('subscribing to a new filter brings the retained messages', () => {
    const b = emptyBroker();
    publish(b, msg('casa/a', '1', 0, true));
    connect(b, 'app');
    expect(subscribe(b, 'app', { filter: 'casa/+', qos: 0 })).toHaveLength(1);
  });
});
