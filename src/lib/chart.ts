// Paul Heckbert's "nice numbers" algorithm: round axis steps, not 8,333.33...
function niceNum(value: number, round: boolean): number {
  const exponent = Math.floor(Math.log10(value));
  const fraction = value / 10 ** exponent;
  let niceFraction: number;

  if (round) {
    if (fraction < 1.5) niceFraction = 1;
    else if (fraction < 3) niceFraction = 2;
    else if (fraction < 7) niceFraction = 5;
    else niceFraction = 10;
  } else {
    if (fraction <= 1) niceFraction = 1;
    else if (fraction <= 2) niceFraction = 2;
    else if (fraction <= 5) niceFraction = 5;
    else niceFraction = 10;
  }

  return niceFraction * 10 ** exponent;
}

export type NiceScale = {
  min: number;
  max: number;
  ticks: number[];
};

export function getNiceScale(
  minValue: number,
  maxValue: number,
  tickCount = 6,
  // Portfolio labels are whole dollars; a smaller step would repeat them.
  minStep = 1
): NiceScale {
  if (minValue === maxValue) {
    minValue -= 1;
    maxValue += 1;
  }

  const range = niceNum(maxValue - minValue, false);
  const step = Math.max(niceNum(range / (tickCount - 1), true), minStep);
  const min = Math.floor(minValue / step) * step;
  const max = Math.ceil(maxValue / step) * step;

  const ticks: number[] = [];
  for (let tick = min; tick <= max + step / 2; tick += step) {
    ticks.push(tick);
  }

  return { min, max, ticks };
}
