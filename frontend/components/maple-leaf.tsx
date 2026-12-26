/** The maple leaf of the ACHOEN autumn look, shared by the header and the promotions. */
export const MAPLE_LEAF_PATH =
  "M12 2l2.1 2.7 3.5-1.5-1.1 3.3 2.8 1.5-3.4 1.1.3 2.4-2.9-1.6-1.3 2-1.3-2-2.9 1.6.3-2.4-3.4-1.1 2.8-1.5-1.1-3.3 3.5 1.5z";

/** A decorative leaf: size, colour and rotation come from `className`. */
export function MapleLeaf({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={MAPLE_LEAF_PATH} />
    </svg>
  );
}
