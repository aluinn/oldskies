/** The stops along the swipe, in order. */
export const VIEWS = ['sky', 'ptolemy', 'copernicus', 'newton', 'einstein', 'you'] as const;
export type View = (typeof VIEWS)[number];
export const LAST_VIEW = VIEWS.length - 1;

/** What a position along the swipe means. 1 is Ptolemy, 2 is Copernicus, 1.5 is half way. */
export interface Blend {
  /** How much of any machinery is showing. */
  machine: number;
  toCopernicus: number;
  toNewton: number;
  toEinstein: number;
  /** Shares of the four drawing styles, always adding up to 1. */
  style: [ptolemy: number, copernicus: number, newton: number, einstein: number];
}

const clamp = (x: number): number => Math.max(0, Math.min(1, x));

export function blendAt(position: number): Blend {
  const toCopernicus = clamp(position - 1);
  const toNewton = clamp(position - 2);
  const toEinstein = clamp(position - 3);
  return {
    machine: clamp(position) * clamp(5 - position),
    toCopernicus,
    toNewton,
    toEinstein,
    style: [1 - toCopernicus, toCopernicus - toNewton, toNewton - toEinstein, toEinstein],
  };
}
