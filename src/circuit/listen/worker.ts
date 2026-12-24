import type { CircuitDoc } from '../../engine/contract';
import { renderListening, type Listening, type Params } from './render';

export type ListenRequest = { id: number; doc: CircuitDoc; params: Params };
export type ListenReply = { id: number } & ({ result: Listening } | { error: string });

const scope = self as unknown as {
  onmessage: (e: MessageEvent<ListenRequest>) => void;
  postMessage(message: ListenReply, transfer?: Transferable[]): void;
};

scope.onmessage = ({ data }) => {
  try {
    const result = renderListening(data.doc, data.params);
    scope.postMessage({ id: data.id, result }, [result.pressure.buffer]);
  } catch (error) {
    scope.postMessage({ id: data.id, error: String(error) });
  }
};
