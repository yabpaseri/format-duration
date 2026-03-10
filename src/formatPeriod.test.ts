import { describe, expect, it } from 'vitest';

import { formatPeriod, formatPeriodISO } from './formatPeriod';

// Helper: create UTC dates to avoid local TZ affecting tests
const utc = (y: number, M: number, d: number, H = 0, m = 0, s = 0, ms = 0) =>
  new Date(Date.UTC(y, M - 1, d, H, m, s, ms));

describe('formatPeriod', () => {
  // --- Basic calendar differences ---

  it('formats year difference', () => {
    expect(
      formatPeriod(utc(2020, 1, 1), utc(2023, 1, 1), "y'年'", {
        timezone: 'UTC',
      }),
    ).toBe('3年');
  });

  it('formats year and month difference', () => {
    expect(
      formatPeriod(utc(2020, 1, 1), utc(2021, 6, 1), "y'年'M'ヶ月'", {
        timezone: 'UTC',
      }),
    ).toBe('1年5ヶ月');
  });

  it('formats year, month, day difference', () => {
    expect(
      formatPeriod(utc(2020, 1, 15), utc(2021, 3, 20), "y'年'M'ヶ月'd'日'", {
        timezone: 'UTC',
      }),
    ).toBe('1年2ヶ月5日');
  });

  it('formats full pattern', () => {
    expect(
      formatPeriod(
        utc(2020, 1, 1, 10, 30, 0),
        utc(2020, 1, 1, 12, 45, 30, 500),
        "H'h' mm'm' ss's' SSS'ms'",
        { timezone: 'UTC' },
      ),
    ).toBe('2h 15m 30s 500ms');
  });

  // --- Padding ---

  it('pads fields with zeros', () => {
    expect(
      formatPeriod(utc(2020, 1, 1), utc(2020, 1, 2, 1, 2, 3), 'dd HH:mm:ss', {
        timezone: 'UTC',
      }),
    ).toBe('01 01:02:03');
  });

  it('does not pad when padWithZeros is false', () => {
    expect(
      formatPeriod(utc(2020, 1, 1), utc(2020, 1, 2, 1, 2, 3), 'dd HH:mm:ss', {
        timezone: 'UTC',
        padWithZeros: false,
      }),
    ).toBe('1 1:2:3');
  });

  // --- Borrow-down (carry) ---

  it('borrows from hours to days when end hour < start hour', () => {
    // Jan 1 22:00 → Jan 3 10:00 = 1d 12h
    expect(
      formatPeriod(
        utc(2020, 1, 1, 22, 0, 0),
        utc(2020, 1, 3, 10, 0, 0),
        "d'd' HH'h'",
        { timezone: 'UTC' },
      ),
    ).toBe('1d 12h');
  });

  it('borrows from months when end day < start day', () => {
    // Jan 31 → Mar 1 = 1 month 1 day (Feb has 29 days in 2020)
    expect(
      formatPeriod(utc(2020, 1, 31), utc(2020, 3, 1), "M'ヶ月'd'日'", {
        timezone: 'UTC',
      }),
    ).toBe('1ヶ月1日');
  });

  it('borrows from years when end month < start month', () => {
    // Nov 2020 → Feb 2021 = 0y 3M
    expect(
      formatPeriod(utc(2020, 11, 1), utc(2021, 2, 1), "y'年'M'ヶ月'", {
        timezone: 'UTC',
      }),
    ).toBe('0年3ヶ月');
  });

  // --- Leap year ---

  it('handles leap year February', () => {
    // Feb 28, 2020 → Mar 1, 2020 = 2 days (2020 is a leap year)
    expect(
      formatPeriod(utc(2020, 2, 28), utc(2020, 3, 1), "d'日'", {
        timezone: 'UTC',
      }),
    ).toBe('2日');
  });

  it('handles non-leap year February', () => {
    // Feb 28, 2021 → Mar 1, 2021 = 1 day
    expect(
      formatPeriod(utc(2021, 2, 28), utc(2021, 3, 1), "d'日'", {
        timezone: 'UTC',
      }),
    ).toBe('1日');
  });

  // --- Absent fields collapse to smaller units ---

  it('collapses years into months when y is absent', () => {
    expect(
      formatPeriod(utc(2020, 1, 1), utc(2022, 1, 1), "M'ヶ月'", {
        timezone: 'UTC',
      }),
    ).toBe('24ヶ月');
  });

  it('collapses months into days when M is absent', () => {
    // Jan 1 → Mar 1, 2020: Jan=31d + Feb=29d = 60d
    expect(
      formatPeriod(utc(2020, 1, 1), utc(2020, 3, 1), "d'd'", {
        timezone: 'UTC',
      }),
    ).toBe('60d');
  });

  it('collapses days into hours when d is absent', () => {
    expect(
      formatPeriod(utc(2020, 1, 1), utc(2020, 1, 3), "H'h'", {
        timezone: 'UTC',
      }),
    ).toBe('48h');
  });

  it('collapses to seconds only', () => {
    // 1h 30m 10s = 5410s
    expect(
      formatPeriod(
        utc(2020, 1, 1, 0, 0, 0),
        utc(2020, 1, 1, 1, 30, 10),
        "s's'",
        { timezone: 'UTC' },
      ),
    ).toBe('5410s');
  });

  // --- Edge cases ---

  it('formats same date as all zeros', () => {
    expect(
      formatPeriod(
        utc(2020, 6, 15),
        utc(2020, 6, 15),
        "y'y' MM'M' dd'd' HH:mm:ss.SSS",
        { timezone: 'UTC' },
      ),
    ).toBe('0y 00M 00d 00:00:00.000');
  });

  it('throws when start is after end', () => {
    expect(() => formatPeriod(utc(2021, 1, 1), utc(2020, 1, 1), 'd')).toThrow(
      RangeError,
    );
  });

  it('throws on NaN start', () => {
    expect(() => formatPeriod(NaN, utc(2020, 1, 1), 'd')).toThrow(RangeError);
  });

  it('throws on invalid Date', () => {
    expect(() =>
      formatPeriod(new Date('invalid'), utc(2020, 1, 1), 'd'),
    ).toThrow(RangeError);
  });

  it('throws on invalid timezone', () => {
    expect(() =>
      formatPeriod(utc(2020, 1, 1), utc(2020, 1, 2), 'd', {
        timezone: 'Invalid/TZ',
      }),
    ).toThrow();
  });

  it('accepts millisecond timestamps', () => {
    const start = Date.UTC(2020, 0, 1);
    const end = Date.UTC(2020, 0, 2);
    expect(formatPeriod(start, end, "d'd'", { timezone: 'UTC' })).toBe('1d');
  });

  // --- Timezone ---

  it('uses specified timezone', () => {
    // 2020-01-01T00:00:00Z in Asia/Tokyo = 2020-01-01T09:00:00+09:00
    // 2020-01-02T00:00:00Z in Asia/Tokyo = 2020-01-02T09:00:00+09:00
    // Difference is still 1 day
    expect(
      formatPeriod(utc(2020, 1, 1), utc(2020, 1, 2), "d'd' HH'h'", {
        timezone: 'Asia/Tokyo',
      }),
    ).toBe('1d 00h');
  });

  it('handles empty format', () => {
    expect(
      formatPeriod(utc(2020, 1, 1), utc(2021, 1, 1), '', {
        timezone: 'UTC',
      }),
    ).toBe('');
  });

  // --- Month-end edge cases ---

  it('handles end-of-month to end-of-month', () => {
    // Jan 31 → Feb 29 (leap year) = 0M 29d
    expect(
      formatPeriod(utc(2020, 1, 31), utc(2020, 2, 29), "M'M' d'd'", {
        timezone: 'UTC',
      }),
    ).toBe('0M 29d');
  });

  // --- Optional blocks ---

  it('optional block: omits zero year', () => {
    // 0y 5M 10d → year omitted
    expect(
      formatPeriod(utc(2020, 1, 1), utc(2020, 6, 11), "[y'年']M'ヶ月'd'日'", {
        timezone: 'UTC',
      }),
    ).toBe('5ヶ月10日');
  });

  it('optional block: shows non-zero year', () => {
    expect(
      formatPeriod(utc(2020, 1, 1), utc(2021, 6, 11), "[y'年']M'ヶ月'd'日'", {
        timezone: 'UTC',
      }),
    ).toBe('1年5ヶ月10日');
  });

  it('optional block: all fields optional', () => {
    expect(
      formatPeriod(utc(2020, 1, 1), utc(2020, 1, 1), "[y'年'M'ヶ月'd'日']", {
        timezone: 'UTC',
      }),
    ).toBe('');
  });

  // --- trimLeadingZeros ---

  it('trim leading: removes leading zero fields', () => {
    // 0y 0M 5d → trim y and M
    expect(
      formatPeriod(utc(2020, 1, 1), utc(2020, 1, 6), "yy'y 'MM'M 'dd'd'", {
        timezone: 'UTC',
        trimLeadingZeros: true,
      }),
    ).toBe('05d');
  });

  // --- trimTrailingZeros ---

  it('trim trailing: removes trailing zero fields', () => {
    // 1h 0m 0s → trim m,s
    expect(
      formatPeriod(
        utc(2020, 1, 1, 0, 0, 0),
        utc(2020, 1, 1, 1, 0, 0),
        'HH:mm:ss',
        { timezone: 'UTC', trimTrailingZeros: true },
      ),
    ).toBe('01');
  });

  it('trim trailing: keeps non-zero trailing fields', () => {
    // 1h 30m 0s → trim s only
    expect(
      formatPeriod(
        utc(2020, 1, 1, 0, 0, 0),
        utc(2020, 1, 1, 1, 30, 0),
        'HH:mm:ss',
        { timezone: 'UTC', trimTrailingZeros: true },
      ),
    ).toBe('01:30');
  });

  // --- Both trim ---

  it('trim both: trims both ends', () => {
    // 0y 3M 0d → trim y (leading) and d (trailing)
    expect(
      formatPeriod(utc(2020, 1, 1), utc(2020, 4, 1), 'yy:MM:dd', {
        timezone: 'UTC',
        trimLeadingZeros: true,
        trimTrailingZeros: true,
      }),
    ).toBe('03');
  });
});

describe('formatPeriodISO', () => {
  it('formats zero period as PT0S', () => {
    expect(
      formatPeriodISO(utc(2020, 1, 1), utc(2020, 1, 1), { timezone: 'UTC' }),
    ).toBe('PT0S');
  });

  it('formats years only', () => {
    expect(
      formatPeriodISO(utc(2020, 1, 1), utc(2023, 1, 1), { timezone: 'UTC' }),
    ).toBe('P3Y');
  });

  it('formats months only', () => {
    expect(
      formatPeriodISO(utc(2020, 1, 1), utc(2020, 6, 1), { timezone: 'UTC' }),
    ).toBe('P5M');
  });

  it('formats days only', () => {
    expect(
      formatPeriodISO(utc(2020, 1, 1), utc(2020, 1, 16), { timezone: 'UTC' }),
    ).toBe('P15D');
  });

  it('formats hours only', () => {
    expect(
      formatPeriodISO(utc(2020, 1, 1, 0), utc(2020, 1, 1, 5), {
        timezone: 'UTC',
      }),
    ).toBe('PT5H');
  });

  it('formats full period', () => {
    expect(
      formatPeriodISO(
        utc(2020, 1, 15, 10, 30, 0),
        utc(2021, 3, 20, 12, 45, 30, 500),
        { timezone: 'UTC' },
      ),
    ).toBe('P1Y2M5DT2H15M30.5S');
  });

  it('formats date part only (no T)', () => {
    expect(
      formatPeriodISO(utc(2020, 1, 1), utc(2021, 3, 20), { timezone: 'UTC' }),
    ).toBe('P1Y2M19D');
  });

  it('formats time part only', () => {
    expect(
      formatPeriodISO(utc(2020, 1, 1, 0, 0, 0), utc(2020, 1, 1, 1, 30, 45), {
        timezone: 'UTC',
      }),
    ).toBe('PT1H30M45S');
  });

  it('formats fractional seconds with trailing zero trimmed', () => {
    expect(
      formatPeriodISO(
        utc(2020, 1, 1, 0, 0, 0, 0),
        utc(2020, 1, 1, 0, 0, 0, 100),
        { timezone: 'UTC' },
      ),
    ).toBe('PT0.1S');
  });

  it('omits zero elements in the middle', () => {
    // 1Y 0M 5D
    expect(
      formatPeriodISO(utc(2020, 3, 15), utc(2021, 3, 20), { timezone: 'UTC' }),
    ).toBe('P1Y5D');
  });

  it('throws when start is after end', () => {
    expect(() => formatPeriodISO(utc(2021, 1, 1), utc(2020, 1, 1))).toThrow(
      RangeError,
    );
  });

  it('throws on invalid date', () => {
    expect(() => formatPeriodISO(NaN, utc(2020, 1, 1))).toThrow(RangeError);
  });
});
