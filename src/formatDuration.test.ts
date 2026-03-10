import { describe, expect, it } from 'vitest';

import { formatDuration, formatDurationISO } from './formatDuration';

describe('formatDuration', () => {
  // --- Basic conversions ---

  it('formats hours, minutes, seconds', () => {
    // 1h 1m 1s = 3661000ms
    expect(formatDuration(3_661_000, 'HH:mm:ss')).toBe('01:01:01');
  });

  it('formats days, hours, minutes, seconds', () => {
    // 1d 1h 1m 1s = 90061000ms
    expect(formatDuration(90_061_000, "d'd' HH'h' mm'm' ss's'")).toBe(
      '1d 01h 01m 01s',
    );
  });

  it('formats milliseconds', () => {
    expect(formatDuration(1_234, 's.SSS')).toBe('1.234');
  });

  it('formats HH:mm:ss.SSS (Apache formatDurationHMS equivalent)', () => {
    expect(formatDuration(90_061_001, 'HH:mm:ss.SSS')).toBe('25:01:01.001');
  });

  // --- Padding ---

  it('pads fields to token length', () => {
    expect(formatDuration(5_000, 'ss')).toBe('05');
    expect(formatDuration(5_000, 'sss')).toBe('005');
  });

  it('does not truncate values longer than token length', () => {
    // 100 seconds
    expect(formatDuration(100_000, 'ss')).toBe('100');
  });

  it('pads milliseconds', () => {
    expect(formatDuration(5, 'SSS')).toBe('005');
    expect(formatDuration(50, 'SSS')).toBe('050');
    expect(formatDuration(500, 'SSS')).toBe('500');
  });

  // --- padWithZeros: false ---

  it('does not pad when padWithZeros is false', () => {
    expect(formatDuration(5_000, 'ss', { padWithZeros: false })).toBe('5');
  });

  it('formats without padding: d H m s', () => {
    expect(
      formatDuration(90_061_001, "d'd' H'h' m'm' s's'", {
        padWithZeros: false,
      }),
    ).toBe('1d 1h 1m 1s');
  });

  // --- Absent fields roll into smaller units ---

  it('rolls days into hours when d is absent', () => {
    // 2d = 48h
    expect(formatDuration(2 * 86_400_000, 'HH:mm:ss')).toBe('48:00:00');
  });

  it('rolls hours into minutes when H is absent', () => {
    // 2h = 120m
    expect(formatDuration(2 * 3_600_000, 'mm:ss')).toBe('120:00');
  });

  it('rolls everything into seconds when only s is present', () => {
    // 1d 1h 1m 1s = 90061s
    expect(formatDuration(90_061_000, 's')).toBe('90061');
  });

  it('rolls everything into milliseconds when only S is present', () => {
    expect(formatDuration(5_000, 'S')).toBe('5000');
  });

  // --- y and M tokens ---

  it('y and M silently produce 0', () => {
    expect(formatDuration(90_061_000, "y'y' M'M' d'd'")).toBe('0y 0M 1d');
  });

  it('y and M produce 00 with padding', () => {
    expect(formatDuration(90_061_000, "yy'y' MM'M'")).toBe('00y 00M');
  });

  // --- Literal text ---

  it('preserves literal text', () => {
    expect(formatDuration(3_661_000, "'Duration:' HH:mm:ss")).toBe(
      'Duration: 01:01:01',
    );
  });

  it('preserves escaped single quote', () => {
    expect(formatDuration(1_000, "s''")).toBe("1'");
  });

  // --- Edge cases ---

  it('formats 0 milliseconds', () => {
    expect(formatDuration(0, 'HH:mm:ss.SSS')).toBe('00:00:00.000');
  });

  it('formats 0 without padding', () => {
    expect(formatDuration(0, 'H:m:s.S', { padWithZeros: false })).toBe(
      '0:0:0.0',
    );
  });

  it('throws on negative duration', () => {
    expect(() => formatDuration(-1, 'HH:mm:ss')).toThrow(RangeError);
  });

  it('throws on NaN', () => {
    expect(() => formatDuration(NaN, 'HH:mm:ss')).toThrow(RangeError);
  });

  it('throws on Infinity', () => {
    expect(() => formatDuration(Infinity, 'HH:mm:ss')).toThrow(RangeError);
  });

  it('throws on negative Infinity', () => {
    expect(() => formatDuration(-Infinity, 'HH:mm:ss')).toThrow(RangeError);
  });

  it('handles very large durations', () => {
    // 1000 days
    const ms = 1000 * 86_400_000;
    expect(formatDuration(ms, "d'd'")).toBe('1000d');
  });

  it('handles empty format', () => {
    expect(formatDuration(1_000, '')).toBe('');
  });

  // --- Optional blocks ---

  it('optional block: omits zero-valued field', () => {
    // 1h 1m 1s, d=0 → optional block omits d
    expect(formatDuration(3_661_000, "[d'd ']HH:mm:ss")).toBe('01:01:01');
  });

  it('optional block: shows non-zero field', () => {
    // 1d 1h 1m 1s
    expect(formatDuration(90_061_000, "[d'd ']HH:mm:ss")).toBe('1d 01:01:01');
  });

  it('optional block: multiple blocks', () => {
    // 1m 1s
    expect(formatDuration(61_000, "[d'd '][H'h '][m'm '][s's']")).toBe('1m 1s');
  });

  it('optional block: all zero produces empty', () => {
    expect(formatDuration(0, "[d'd '][H'h '][m'm '][s's']")).toBe('');
  });

  it('optional block: Apache example d + [H,m] + s', () => {
    // d'd'[H'h'm'm']s's'
    // 1 day
    expect(formatDuration(86_400_000, "d'd'[H'h'm'm']s's'")).toBe('1d0s');
    // 1 hour
    expect(formatDuration(3_600_000, "d'd'[H'h'm'm']s's'")).toBe('0d1h0s');
    // 1 minute
    expect(formatDuration(60_000, "d'd'[H'h'm'm']s's'")).toBe('0d1m0s');
    // zero
    expect(formatDuration(0, "d'd'[H'h'm'm']s's'")).toBe('0d0s');
  });

  it('optional block: Apache example [d,H,m] + s', () => {
    // [d'd'H'h'm'm']s's'
    // 1 day
    expect(formatDuration(86_400_000, "[d'd'H'h'm'm']s's'")).toBe('1d0s');
    // 1 hour
    expect(formatDuration(3_600_000, "[d'd'H'h'm'm']s's'")).toBe('1h0s');
    // 1 minute
    expect(formatDuration(60_000, "[d'd'H'h'm'm']s's'")).toBe('1m0s');
    // zero
    expect(formatDuration(0, "[d'd'H'h'm'm']s's'")).toBe('0s');
  });

  it('optional block: all fields optional', () => {
    // [d'd'H'h'm'm's's']
    // 1 day
    expect(formatDuration(86_400_000, "[d'd'H'h'm'm's's']")).toBe('1d');
    // 1 hour
    expect(formatDuration(3_600_000, "[d'd'H'h'm'm's's']")).toBe('1h');
    // 1 minute
    expect(formatDuration(60_000, "[d'd'H'h'm'm's's']")).toBe('1m');
    // zero
    expect(formatDuration(0, "[d'd'H'h'm'm's's']")).toBe('');
  });

  it('optional block: leading literal with non-zero field', () => {
    // ['{'d'}'] → shows {1} when d=1
    expect(formatDuration(86_400_000, "['{'d'}']HH':'mm")).toBe('{1}00:00');
    // d=0 → no braces
    expect(formatDuration(3_600_000, "['{'d'}']HH':'mm")).toBe('01:00');
  });

  // --- trimLeadingZeros ---

  it('trim leading: removes leading zero fields', () => {
    // H=0, m=5, s=30
    expect(
      formatDuration(330_000, 'HH:mm:ss', {
        trimLeadingZeros: true,
      }),
    ).toBe('05:30');
  });

  it('trim leading: removes multiple leading zeros', () => {
    // d=0, H=0, m=0, s=5
    expect(
      formatDuration(5_000, "d'd 'HH'h 'mm'm 'ss's'", {
        trimLeadingZeros: true,
      }),
    ).toBe('05s');
  });

  it('trim leading: no effect when first field is non-zero', () => {
    expect(
      formatDuration(90_061_000, 'HH:mm:ss', {
        trimLeadingZeros: true,
      }),
    ).toBe('25:01:01');
  });

  it('trim leading: all zeros produces empty', () => {
    expect(formatDuration(0, 'HH:mm:ss', { trimLeadingZeros: true })).toBe('');
  });

  // --- trimTrailingZeros ---

  it('trim trailing: removes trailing zero fields', () => {
    // H=1, m=0, s=0
    expect(
      formatDuration(3_600_000, 'HH:mm:ss', {
        trimTrailingZeros: true,
      }),
    ).toBe('01');
  });

  it('trim trailing: removes with separators', () => {
    // H=1, m=30, s=0
    expect(
      formatDuration(5_400_000, 'HH:mm:ss', {
        trimTrailingZeros: true,
      }),
    ).toBe('01:30');
  });

  it('trim trailing: no effect when last field is non-zero', () => {
    expect(
      formatDuration(3_661_000, 'HH:mm:ss', {
        trimTrailingZeros: true,
      }),
    ).toBe('01:01:01');
  });

  // --- Both trim ---

  it('trim both leading and trailing', () => {
    // d=0, H=0, m=5, s=0 → only m remains
    expect(
      formatDuration(300_000, 'dd:HH:mm:ss', {
        trimLeadingZeros: true,
        trimTrailingZeros: true,
      }),
    ).toBe('05');
  });

  it('trim both: all zeros produces empty', () => {
    expect(
      formatDuration(0, 'HH:mm:ss', {
        trimLeadingZeros: true,
        trimTrailingZeros: true,
      }),
    ).toBe('');
  });
});

describe('formatDurationISO', () => {
  it('formats zero as PT0S', () => {
    expect(formatDurationISO(0)).toBe('PT0S');
  });

  it('formats days only', () => {
    expect(formatDurationISO(2 * 86_400_000)).toBe('P2D');
  });

  it('formats hours only', () => {
    expect(formatDurationISO(3_600_000)).toBe('PT1H');
  });

  it('formats minutes only', () => {
    expect(formatDurationISO(60_000)).toBe('PT1M');
  });

  it('formats seconds only', () => {
    expect(formatDurationISO(5_000)).toBe('PT5S');
  });

  it('formats milliseconds as fractional seconds', () => {
    expect(formatDurationISO(1_500)).toBe('PT1.5S');
  });

  it('formats milliseconds with trailing zero trimmed', () => {
    expect(formatDurationISO(1_100)).toBe('PT1.1S');
  });

  it('formats sub-second milliseconds', () => {
    expect(formatDurationISO(999)).toBe('PT0.999S');
  });

  it('formats full breakdown', () => {
    // 1d 2h 3m 4s 5ms
    const ms = 86_400_000 + 2 * 3_600_000 + 3 * 60_000 + 4_000 + 5;
    expect(formatDurationISO(ms)).toBe('P1DT2H3M4.005S');
  });

  it('formats days and time', () => {
    // 1d 1h
    expect(formatDurationISO(86_400_000 + 3_600_000)).toBe('P1DT1H');
  });

  it('formats large values', () => {
    // 1000 days
    expect(formatDurationISO(1000 * 86_400_000)).toBe('P1000D');
  });

  it('omits zero elements in the middle', () => {
    // 1d 0h 5m
    expect(formatDurationISO(86_400_000 + 5 * 60_000)).toBe('P1DT5M');
  });

  it('throws on negative', () => {
    expect(() => formatDurationISO(-1)).toThrow(RangeError);
  });

  it('throws on NaN', () => {
    expect(() => formatDurationISO(NaN)).toThrow(RangeError);
  });

  it('throws on Infinity', () => {
    expect(() => formatDurationISO(Infinity)).toThrow(RangeError);
  });
});
