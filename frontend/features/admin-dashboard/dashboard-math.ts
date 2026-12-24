/** One day of the revenue chart. */
export type ChartPoint = {
  date: string;
  value: number;
  orders: number;
};

/** The smallest 1, 2 or 5 × 10^n that is at least the value, so the axis ends on a round number. */
export function niceMax(value: number): number {
  if (!(value > 0)) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 5, 10].find((factor) => factor * magnitude >= value);
  return (step ?? 10) * magnitude;
}

/** Ticks from 0 to a niceMax value in round steps: 1 and 5 in fifths, 2 in quarters. */
export function buildTicks(max: number): number[] {
  const leading = Math.round(max / 10 ** Math.floor(Math.log10(max)));
  const count = leading === 2 ? 4 : 5;
  return Array.from({ length: count + 1 }, (_, index) => (max / count) * index);
}

/** Positions of the points in a box of the given size: x spreads evenly, y grows upwards from 0 to max. */
export function toCoordinates(
  values: readonly number[],
  max: number,
  width: number,
  height: number,
): { x: number; y: number }[] {
  const step = values.length > 1 ? width / (values.length - 1) : 0;
  return values.map((value, index) => ({
    x: values.length > 1 ? index * step : width / 2,
    y: height - (Math.max(0, value) / max) * height,
  }));
}

/** The SVG path of a line through the points, and of the area under it. */
export function buildPaths(
  points: readonly { x: number; y: number }[],
  height: number,
): { line: string; area: string } {
  if (points.length === 0) return { line: "", area: "" };
  const line = points
    .map(
      ({ x, y }, index) => `${index === 0 ? "M" : "L"}${round(x)},${round(y)}`,
    )
    .join(" ");
  const first = points[0];
  const last = points[points.length - 1];
  const area = `${line} L${round(last.x)},${height} L${round(first.x)},${height} Z`;
  return { line, area };
}

/** The index of the point nearest to a horizontal position from 0 to 1. */
export function nearestIndex(ratio: number, count: number): number {
  if (count <= 1) return 0;
  const clamped = Math.min(1, Math.max(0, ratio));
  return Math.round(clamped * (count - 1));
}

/** Indices of at most `max` labels, evenly spaced and always with the first and the last. */
export function labelIndices(count: number, max: number): number[] {
  if (count <= 0) return [];
  if (count <= max) return Array.from({ length: count }, (_, index) => index);
  const step = (count - 1) / (max - 1);
  return Array.from({ length: max }, (_, index) => Math.round(index * step));
}

/** "2026-12-24" becomes "24/12". */
export function shortDate(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}`;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
