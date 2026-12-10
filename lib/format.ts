const numberFormat = (digits: number) =>
  new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: true,
  });

const pctFormat = numberFormat(2);
const kappaFormat = numberFormat(3);
const secondsFormat = numberFormat(3);
const integerFormat = new Intl.NumberFormat("es-ES", {
  maximumFractionDigits: 0,
  useGrouping: true,
});

export function formatPct(value: number): string {
  return `${pctFormat.format(value)} %`;
}

export function formatKappa(value: number): string {
  return kappaFormat.format(value);
}

export function formatCount(value: number): string {
  return integerFormat.format(value);
}

export function formatSeconds(value: number): string {
  return formatSecondsToward(value, value);
}

/** Keep the decimal pattern of the final reading while the label counts up. */
export function formatSecondsToward(value: number, target: number): string {
  if (target >= 100) return `${integerFormat.format(Math.round(value))} s`;
  return `${secondsFormat.format(value)} s`;
}

export function formatSigned(value: number, digits = 2): string {
  const body = new Intl.NumberFormat("es-ES", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Math.abs(value));
  if (value > 0) return `+${body}`;
  if (value < 0) return `−${body}`;
  return body;
}
