import { defineSymbol } from './_kit';

/** A box with a plug mark: a consumer whose value is deliberately not shown. */
export default defineSymbol({
  type: 'car-load',
  body: 32,
  half: 9,
  draw: () => (
    <>
      <rect x={-16} y={-9} width={32} height={18} rx={4} className="sym-body" />
      <path d="M-7 0H7M-3 -4V4M3 -4V4" className="sym-line" />
    </>
  ),
});
