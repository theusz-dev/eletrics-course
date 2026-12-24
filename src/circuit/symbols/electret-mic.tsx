import { defineSymbol } from './_kit';

/** Microphone: the capsule circle with its diaphragm as a bar. */
export default defineSymbol({
  type: 'electret-mic',
  body: 24,
  half: 14,
  draw: () => (
    <>
      <circle r={12} className="sym-body" />
      <path d="M-13 -13H13" strokeWidth={3} />
    </>
  ),
});
