import { type Field, parsePattern } from './parser';
import { collectFields, renderTokens } from './render';

export interface FormatDurationOptions {
  padWithZeros?: boolean;
  trimLeadingZeros?: boolean;
  trimTrailingZeros?: boolean;
}

const MS_PER_DAY = 86_400_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_MINUTE = 60_000;
const MS_PER_SECOND = 1_000;

/** Fields supported by formatDuration (d and below). y and M silently return 0. */
const DURATION_UNITS: { field: Field; divisor: number }[] = [
  { field: 'd', divisor: MS_PER_DAY },
  { field: 'H', divisor: MS_PER_HOUR },
  { field: 'm', divisor: MS_PER_MINUTE },
  { field: 's', divisor: MS_PER_SECOND },
  { field: 'S', divisor: 1 },
];

/**
 * Format a duration given in milliseconds using a pattern string.
 *
 * Supported tokens: d (days), H (hours), m (minutes), s (seconds), S (milliseconds).
 * y and M are accepted but always produce 0 (use `formatPeriod` for calendar-aware formatting).
 *
 * @param durationMillis - Duration in milliseconds (must be >= 0)
 * @param format - Pattern string (e.g. `"d'd' HH'h' mm'm' ss's'"`)
 * @param options - Optional settings
 * @param options.padWithZeros - Whether to zero-pad fields to their token length (default: true)
 * @param options.trimLeadingZeros - Whether to trim leading zero-valued fields and adjacent literals (default: false)
 * @param options.trimTrailingZeros - Whether to trim trailing zero-valued fields and adjacent literals (default: false)
 * @throws {RangeError} If durationMillis is negative
 */
export function formatDuration(
  durationMillis: number,
  format: string,
  options?: FormatDurationOptions,
): string {
  if (!Number.isFinite(durationMillis) || durationMillis < 0) {
    throw new RangeError('durationMillis must be a finite number >= 0');
  }

  const padWithZeros = options?.padWithZeros ?? true;
  const tokens = parsePattern(format);

  // Determine which fields are present in the pattern (including inside optional blocks)
  const presentFields = collectFields(tokens);

  // Break down milliseconds into components.
  // Only fields present in the pattern consume from the remainder;
  // absent fields roll their value into the next smaller unit.
  const values = new Map<Field, number>();
  let remaining = Math.floor(durationMillis);

  // y and M always 0 for formatDuration
  values.set('y', 0);
  values.set('M', 0);

  for (const { field, divisor } of DURATION_UNITS) {
    if (presentFields.has(field)) {
      const val = Math.floor(remaining / divisor);
      remaining -= val * divisor;
      values.set(field, val);
    } else {
      values.set(field, 0);
    }
  }

  return renderTokens(tokens, values, {
    padWithZeros,
    trimLeadingZeros: options?.trimLeadingZeros,
    trimTrailingZeros: options?.trimTrailingZeros,
  });
}

/**
 * Format a duration in milliseconds as an ISO 8601 duration string.
 *
 * Output uses days and smaller units: `PnDTnHnMn.nnnS`.
 * Zero elements are omitted. A zero duration returns `"PT0S"`.
 * Fractional seconds have trailing zeros trimmed.
 *
 * @param durationMillis - Duration in milliseconds (must be >= 0)
 * @returns ISO 8601 duration string
 * @throws {RangeError} If durationMillis is negative, NaN, or Infinity
 */
export function formatDurationISO(durationMillis: number): string {
  if (!Number.isFinite(durationMillis) || durationMillis < 0) {
    throw new RangeError('durationMillis must be a finite number >= 0');
  }

  let remaining = Math.floor(durationMillis);

  const days = Math.floor(remaining / MS_PER_DAY);
  remaining -= days * MS_PER_DAY;
  const hours = Math.floor(remaining / MS_PER_HOUR);
  remaining -= hours * MS_PER_HOUR;
  const minutes = Math.floor(remaining / MS_PER_MINUTE);
  remaining -= minutes * MS_PER_MINUTE;
  const seconds = Math.floor(remaining / MS_PER_SECOND);
  const milliseconds = remaining - seconds * MS_PER_SECOND;

  let datePart = '';
  if (days > 0) datePart += `${days}D`;

  let timePart = '';
  if (hours > 0) timePart += `${hours}H`;
  if (minutes > 0) timePart += `${minutes}M`;
  if (milliseconds > 0) {
    const frac = String(milliseconds).padStart(3, '0').replace(/0+$/, '');
    timePart += `${seconds}.${frac}S`;
  } else if (seconds > 0) {
    timePart += `${seconds}S`;
  }

  if (datePart === '' && timePart === '') return 'PT0S';

  return `P${datePart}${timePart.length > 0 ? 'T' : ''}${timePart}`;
}
