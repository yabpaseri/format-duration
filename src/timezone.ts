/** Date components in a specific timezone. */
export interface DateComponents {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number; // 0-23
  minute: number; // 0-59
  second: number; // 0-59
  millisecond: number; // 0-999
}

/**
 * Extract date components for a given Date in the local timezone.
 */
export function getLocalComponents(date: Date): DateComponents {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: date.getHours(),
    minute: date.getMinutes(),
    second: date.getSeconds(),
    millisecond: date.getMilliseconds(),
  };
}

/**
 * Extract date components for a given Date in a specific IANA timezone.
 * Uses Intl.DateTimeFormat for timezone conversion.
 */
export function getTzComponents(date: Date, timezone: string): DateComponents {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes): number => {
    const part = parts.find((p) => p.type === type);
    return part ? Number(part.value) : 0;
  };

  const hour = get('hour') === 24 ? 0 : get('hour');
  // Milliseconds are timezone-independent; derive from the raw timestamp.
  const millisecond = ((date.getTime() % 1000) + 1000) % 1000;

  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour,
    minute: get('minute'),
    second: get('second'),
    millisecond,
  };
}

/**
 * Get the number of days in a specific month (1-indexed) of a given year.
 */
export function daysInMonth(year: number, month: number): number {
  // Day 0 of the next month = last day of the current month
  return new Date(year, month, 0).getDate();
}
