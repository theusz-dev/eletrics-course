/**
 * Lesson 21.2: a small MQTT broker that runs in the page, and a house around
 * it. The rules follow MQTT 3.1.1: topic filters with `+` and `#`, retained
 * messages, QoS 0 and 1 (delivered at the lower of the publish and the
 * subscription), persistent sessions and the last will. Nothing leaves the
 * browser. Pure, tested in broker.test.ts.
 */

export type Qos = 0 | 1;

export interface Message {
  topic: string;
  payload: string;
  qos: Qos;
  retain: boolean;
}

export interface Subscription {
  filter: string;
  qos: Qos;
}

export interface Client {
  connected: boolean;
  /** The broker keeps the subscriptions and QoS 1 messages while it is away. */
  persistent: boolean;
  subs: Subscription[];
  queue: Message[];
  will?: Message | undefined;
}

export interface Broker {
  clients: Record<string, Client>;
  retained: Record<string, Message>;
}

export interface Delivery {
  to: string;
  message: Message;
}

export const emptyBroker = (): Broker => ({ clients: {}, retained: {} });

/** Does a subscription filter take this topic? */
export function matches(filter: string, topic: string): boolean {
  const f = filter.split('/');
  const t = topic.split('/');
  // Wildcards at the first level do not take the broker's own `$` topics.
  if (topic.startsWith('$') && (f[0] === '#' || f[0] === '+')) return false;
  for (let i = 0; i < f.length; i++) {
    if (f[i] === '#') return i === f.length - 1;
    if (i >= t.length) return false;
    if (f[i] !== '+' && f[i] !== t[i]) return false;
  }
  return f.length === t.length;
}

const lower = (a: Qos, b: Qos): Qos => (a < b ? a : b);

/** Highest QoS the client subscribed with for this topic, or null. */
function subscribed(client: Client, topic: string): Qos | null {
  const all = client.subs.filter((s) => matches(s.filter, topic)).map((s) => s.qos);
  return all.length ? (Math.max(...all) as Qos) : null;
}

export function publish(broker: Broker, message: Message): Delivery[] {
  if (message.retain) {
    // An empty retained message erases the one kept for the topic.
    if (message.payload === '') delete broker.retained[message.topic];
    else broker.retained[message.topic] = { ...message };
  }
  const out: Delivery[] = [];
  for (const [id, client] of Object.entries(broker.clients)) {
    const granted = subscribed(client, message.topic);
    if (granted === null) continue;
    // A subscriber that already existed receives it without the retain mark.
    const copy = { ...message, qos: lower(message.qos, granted), retain: false };
    if (client.connected) out.push({ to: id, message: copy });
    else if (client.persistent && copy.qos === 1) client.queue.push(copy);
  }
  return out;
}

export function subscribe(broker: Broker, id: string, sub: Subscription): Delivery[] {
  const client = broker.clients[id];
  if (!client) return [];
  client.subs = [...client.subs.filter((s) => s.filter !== sub.filter), sub];
  if (!client.connected) return [];
  return Object.values(broker.retained)
    .filter((m) => matches(sub.filter, m.topic))
    .map((m) => ({ to: id, message: { ...m, qos: lower(m.qos, sub.qos) } }));
}

export interface ConnectOptions {
  subs?: Subscription[];
  persistent?: boolean;
  will?: Message | undefined;
}

export function connect(broker: Broker, id: string, options: ConnectOptions = {}): Delivery[] {
  const old = broker.clients[id];
  const persistent = options.persistent ?? false;
  const resume = persistent && old?.persistent;
  const queued = resume ? old.queue : [];
  broker.clients[id] = {
    connected: true,
    persistent,
    subs: resume ? old.subs : [],
    queue: [],
    will: options.will,
  };
  const out: Delivery[] = queued.map((message) => ({ to: id, message }));
  for (const sub of options.subs ?? []) out.push(...subscribe(broker, id, sub));
  return out;
}

/** `clean` is a goodbye (DISCONNECT): the will is thrown away. */
export function disconnect(broker: Broker, id: string, clean: boolean): Delivery[] {
  const client = broker.clients[id];
  if (!client?.connected) return [];
  client.connected = false;
  const will = client.will;
  client.will = undefined;
  if (!client.persistent) client.subs = [];
  return !clean && will ? publish(broker, will) : [];
}
