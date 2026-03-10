import { type Field, parsePattern } from './parser';
import { collectFields, renderTokens } from './render';
import {
  type DateComponents,
  daysInMonth,
  getLocalComponents,
  getTzComponents,
} from './timezone';

export interface FormatPeriodOptions {
  padWithZeros?: boolean;
  trimLeadingZeros?: boolean;
  trimTrailingZeros?: boolean;
  timezone?: string;
}

/**
 * Format the period between two dates using a pattern string.
 *
 * Supports all tokens: y (years), M (months), d (days), H (hours), m (minutes),
 * s (seconds), S (milliseconds). Calendar-aware calculation respects month lengths
 * and leap years.
 *
 * @param start - Start date (Date object or milliseconds since epoch)
 * @param end - End date (Date object or milliseconds since epoch)
 * @param format - Pattern string (e.g. `"y'年'M'ヶ月'd'日'"`)
 * @param options - Optional settings
 * @param options.padWithZeros - Whether to zero-pad fields (default: true)
 * @param options.trimLeadingZeros - Whether to trim leading zero-valued fields and adjacent literals (default: false)
 * @param options.trimTrailingZeros - Whether to trim trailing zero-valued fields and adjacent literals (default: false)
 * @param options.timezone - IANA timezone string (e.g. "Asia/Tokyo"). Defaults to local timezone.
 * @throws {RangeError} If start is after end
 */
export function formatPeriod(
  start: number | Date,
  end: number | Date,
  format: string,
  options?: FormatPeriodOptions,
): string {
  const startDate = start instanceof Date ? start : new Date(start);
  const endDate = end instanceof Date ? end : new Date(end);

  if (
    !Number.isFinite(startDate.getTime()) ||
    !Number.isFinite(endDate.getTime())
  ) {
    throw new RangeError('start and end must be valid dates');
  }
  if (startDate.getTime() > endDate.getTime()) {
    throw new RangeError('start must not be after end');
  }

  const padWithZeros = options?.padWithZeros ?? true;
  const tokens = parsePattern(format);

  // Determine which fields are present in the pattern (including inside optional blocks)
  const presentFields = collectFields(tokens);

  // Get date components in the appropriate timezone
  const tz = options?.timezone;
  const s = tz ? getTzComponents(startDate, tz) : getLocalComponents(startDate);
  const e = tz ? getTzComponents(endDate, tz) : getLocalComponents(endDate);

  // Calculate calendar difference with borrow-down
  const diff = calculateDiff(s, e);

  // Collapse absent fields into smaller units
  const values = collapseFields(diff, presentFields, s);

  return renderTokens(tokens, values, {
    padWithZeros,
    trimLeadingZeros: options?.trimLeadingZeros,
    trimTrailingZeros: options?.trimTrailingZeros,
  });
}

export interface FormatPeriodISOOptions {
  timezone?: string;
}

/**
 * Format the period between two dates as an ISO 8601 duration string.
 *
 * Output uses the full range: `PnYnMnDTnHnMn.nnnS`.
 * Zero elements are omitted. A zero period returns `"PT0S"`.
 * Fractional seconds have trailing zeros trimmed.
 *
 * @param start - Start date (Date object or milliseconds since epoch)
 * @param end - End date (Date object or milliseconds since epoch)
 * @param options - Optional settings
 * @param options.timezone - IANA timezone string (e.g. "Asia/Tokyo"). Defaults to local timezone.
 * @returns ISO 8601 duration string
 * @throws {RangeError} If start is after end or dates are invalid
 */
export function formatPeriodISO(
  start: number | Date,
  end: number | Date,
  options?: FormatPeriodISOOptions,
): string {
  const startDate = start instanceof Date ? start : new Date(start);
  const endDate = end instanceof Date ? end : new Date(end);

  if (
    !Number.isFinite(startDate.getTime()) ||
    !Number.isFinite(endDate.getTime())
  ) {
    throw new RangeError('start and end must be valid dates');
  }
  if (startDate.getTime() > endDate.getTime()) {
    throw new RangeError('start must not be after end');
  }

  const tz = options?.timezone;
  const s = tz ? getTzComponents(startDate, tz) : getLocalComponents(startDate);
  const e = tz ? getTzComponents(endDate, tz) : getLocalComponents(endDate);

  const diff = calculateDiff(s, e);

  let datePart = '';
  if (diff.years > 0) datePart += `${diff.years}Y`;
  if (diff.months > 0) datePart += `${diff.months}M`;
  if (diff.days > 0) datePart += `${diff.days}D`;

  let timePart = '';
  if (diff.hours > 0) timePart += `${diff.hours}H`;
  if (diff.minutes > 0) timePart += `${diff.minutes}M`;
  if (diff.milliseconds > 0) {
    const frac = String(diff.milliseconds).padStart(3, '0').replace(/0+$/, '');
    timePart += `${diff.seconds}.${frac}S`;
  } else if (diff.seconds > 0) {
    timePart += `${diff.seconds}S`;
  }

  if (datePart === '' && timePart === '') return 'PT0S';

  return `P${datePart}${timePart.length > 0 ? 'T' : ''}${timePart}`;
}

interface Diff {
  years: number;
  months: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  milliseconds: number;
}

/**
 * Calculate the calendar difference between two DateComponents.
 * Uses borrow-down from larger units when a smaller component is negative.
 * Follows Apache DurationFormatUtils algorithm: borrows days from start's month.
 */
function calculateDiff(s: DateComponents, e: DateComponents): Diff {
  let years = e.year - s.year;
  let months = e.month - s.month;
  let days = e.day - s.day;
  let hours = e.hour - s.hour;
  let minutes = e.minute - s.minute;
  let seconds = e.second - s.second;
  let milliseconds = e.millisecond - s.millisecond;

  if (milliseconds < 0) {
    milliseconds += 1000;
    seconds--;
  }
  if (seconds < 0) {
    seconds += 60;
    minutes--;
  }
  if (minutes < 0) {
    minutes += 60;
    hours--;
  }
  if (hours < 0) {
    hours += 24;
    days--;
  }

  // Normalize months/years before handling days,
  // so months is non-negative for the day-borrow loop.
  if (months < 0) {
    months += 12;
    years--;
  }

  // Borrow from months using start's month length (Apache algorithm).
  // Advance curMonth along the start date so each borrow uses the correct month length.
  let curYear = s.year;
  let curMonth = s.month;
  while (days < 0) {
    days += daysInMonth(curYear, curMonth);
    months--;
    curMonth++;
    if (curMonth > 12) {
      curMonth = 1;
      curYear++;
    }
  }

  // months may have gone negative again after day-borrows
  if (months < 0) {
    months += 12;
    years--;
  }

  return { years, months, days, hours, minutes, seconds, milliseconds };
}

/**
 * Collapse absent fields into smaller units.
 * If a field is not in the pattern, its value is rolled into the next smaller unit.
 */
function collapseFields(
  diff: Diff,
  presentFields: Set<Field>,
  startComponents: DateComponents,
): Map<Field, number> {
  let { years, months, days, hours, minutes, seconds, milliseconds } = diff;

  // y → M (1 year = 12 months)
  if (!presentFields.has('y')) {
    months += years * 12;
    years = 0;
  }

  // M → d (approximate: use actual month lengths from start date forward)
  if (!presentFields.has('M')) {
    if (months > 0) {
      let extraDays = 0;
      let y = startComponents.year;
      let m = startComponents.month;
      for (let i = 0; i < months; i++) {
        extraDays += daysInMonth(y, m);
        m++;
        if (m > 12) {
          m = 1;
          y++;
        }
      }
      days += extraDays;
      months = 0;
    }
  }

  // d → H (1 day = 24 hours)
  if (!presentFields.has('d')) {
    hours += days * 24;
    days = 0;
  }

  // H → m (1 hour = 60 minutes)
  if (!presentFields.has('H')) {
    minutes += hours * 60;
    hours = 0;
  }

  // m → s (1 minute = 60 seconds)
  if (!presentFields.has('m')) {
    seconds += minutes * 60;
    minutes = 0;
  }

  // s → S (1 second = 1000 milliseconds)
  if (!presentFields.has('s')) {
    milliseconds += seconds * 1000;
    seconds = 0;
  }

  const values = new Map<Field, number>();
  values.set('y', years);
  values.set('M', months);
  values.set('d', days);
  values.set('H', hours);
  values.set('m', minutes);
  values.set('s', seconds);
  values.set('S', milliseconds);

  return values;
}
