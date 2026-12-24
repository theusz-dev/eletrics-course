/**
 * The house of lesson 21.2: a presence sensor, a lamp, an automation that
 * turns the lamp on and a phone, all talking only through the broker.
 * Immutable steps over a plain state, tested in casa-mqtt.test.ts.
 */
import {
  connect,
  disconnect,
  emptyBroker,
  publish,
  subscribe,
  type Broker,
  type Delivery,
  type Message,
  type Qos,
} from './broker';

export const TOPICS = {
  presence: 'casa/sala/presenca',
  sensorStatus: 'casa/sala/sensor/status',
  command: 'casa/sala/lampada/set',
  state: 'casa/sala/lampada/estado',
} as const;

export const APP_FILTERS = [
  'casa/#',
  'casa/sala/lampada/estado',
  'casa/+/presenca',
  'casa/sala/+',
] as const;

export type ClientId = 'sensor' | 'lampada' | 'automacao' | 'app';

export const NAMES: Record<ClientId, string> = {
  sensor: 'Sensor de presença',
  lampada: 'Lâmpada',
  automacao: 'Automação',
  app: 'Celular',
};

export interface Options {
  /** Publish the lamp state and the sensor status as retained. */
  retain: boolean;
  /** QoS of the commands and of the lamp subscription. */
  qos: Qos;
  /** The lamp keeps its session while it is away. */
  persistent: boolean;
}

export interface LogLine {
  n: number;
  from: ClientId | 'broker';
  message: Message;
  to: ClientId[];
}

export interface House {
  broker: Broker;
  options: Options;
  lamp: boolean;
  /** Last payload the phone received on each topic. */
  phone: Record<string, string>;
  appFilter: string;
  log: LogLine[];
  count: number;
}

export const DEFAULT_OPTIONS: Options = { retain: true, qos: 0, persistent: false };

const clone = (h: House): House => structuredClone(h);
const online = (h: House, id: ClientId) => h.broker.clients[id]?.connected === true;

const WILL: Message = { topic: TOPICS.sensorStatus, payload: 'offline', qos: 0, retain: true };

/** Publishes and lets every receiver react, in order. */
function send(h: House, from: ClientId | 'broker', message: Message) {
  deliver(h, from, message, publish(h.broker, message));
}

function deliver(h: House, from: ClientId | 'broker', message: Message, out: Delivery[]) {
  h.count += 1;
  h.log = [{ n: h.count, from, message, to: out.map((d) => d.to as ClientId) }, ...h.log].slice(
    0,
    12,
  );
  for (const d of out) react(h, d.to as ClientId, d.message);
}

function react(h: House, id: ClientId, m: Message) {
  if (id === 'app') h.phone[m.topic] = m.payload;
  if (id === 'lampada' && m.topic === TOPICS.command) {
    h.lamp = m.payload === 'ON';
    send(h, 'lampada', {
      topic: TOPICS.state,
      payload: h.lamp ? 'ON' : 'OFF',
      qos: 0,
      retain: h.options.retain,
    });
  }
  if (id === 'automacao' && m.topic === TOPICS.presence && m.payload === 'detectado')
    send(h, 'automacao', {
      topic: TOPICS.command,
      payload: 'ON',
      qos: h.options.qos,
      retain: false,
    });
}

/** Retained and queued messages that arrive on connecting or subscribing. */
function receive(h: House, out: Delivery[]) {
  for (const d of out) deliver(h, 'broker', d.message, [d]);
}

function join(h: House, id: ClientId) {
  if (id === 'sensor') {
    receive(h, connect(h.broker, id, { will: WILL }));
    send(h, id, {
      topic: TOPICS.sensorStatus,
      payload: 'online',
      qos: 0,
      retain: h.options.retain,
    });
  } else if (id === 'lampada') {
    receive(
      h,
      connect(h.broker, id, {
        persistent: h.options.persistent,
        subs: [{ filter: TOPICS.command, qos: h.options.qos }],
      }),
    );
  } else if (id === 'automacao') {
    receive(h, connect(h.broker, id, { subs: [{ filter: TOPICS.presence, qos: 0 }] }));
  } else {
    h.phone = {};
    receive(h, connect(h.broker, id, { subs: [{ filter: h.appFilter, qos: 0 }] }));
  }
}

export function createHouse(options: Options = DEFAULT_OPTIONS): House {
  const h: House = {
    broker: emptyBroker(),
    options: { ...options },
    lamp: false,
    phone: {},
    appFilter: APP_FILTERS[0],
    log: [],
    count: 0,
  };
  for (const id of ['automacao', 'lampada', 'app', 'sensor'] as const) join(h, id);
  h.log = [];
  return h;
}

export const isOnline = online;

export function command(house: House, payload: 'ON' | 'OFF'): House {
  const h = clone(house);
  if (online(h, 'app'))
    send(h, 'app', { topic: TOPICS.command, payload, qos: h.options.qos, retain: false });
  return h;
}

export function motion(house: House): House {
  const h = clone(house);
  if (online(h, 'sensor'))
    send(h, 'sensor', { topic: TOPICS.presence, payload: 'detectado', qos: 0, retain: false });
  return h;
}

/** `pulled` is the power cord: no goodbye, so the broker sends the will. */
export function unplug(house: House, id: ClientId): House {
  const h = clone(house);
  const will = h.broker.clients[id]?.will;
  const out = disconnect(h.broker, id, false);
  if (will) deliver(h, 'broker', will, out);
  return h;
}

export function plug(house: House, id: ClientId): House {
  const h = clone(house);
  if (!online(h, id)) join(h, id);
  return h;
}

export function setOptions(house: House, patch: Partial<Options>): House {
  const h = clone(house);
  h.options = { ...h.options, ...patch };
  // QoS and session type are agreed when connecting: reconnect the lamp.
  if ((patch.qos !== undefined || patch.persistent !== undefined) && online(h, 'lampada')) {
    disconnect(h.broker, 'lampada', true);
    delete h.broker.clients.lampada;
    join(h, 'lampada');
  }
  return h;
}

export function setAppFilter(house: House, filter: string): House {
  const h = clone(house);
  h.appFilter = filter;
  h.phone = {};
  const app = h.broker.clients.app;
  if (app) app.subs = [];
  receive(h, subscribe(h.broker, 'app', { filter, qos: 0 }));
  return h;
}
