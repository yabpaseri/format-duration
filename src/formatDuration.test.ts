import { describe, expect, it } from 'vitest';

import { formatDuration } from './formatDuration';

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
});
