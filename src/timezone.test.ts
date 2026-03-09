import { describe, expect, it } from 'vitest';

import { daysInMonth, getLocalComponents, getTzComponents } from './timezone';

describe('daysInMonth', () => {
  it('returns 31 for January', () => {
    expect(daysInMonth(2020, 1)).toBe(31);
  });

  it('returns 28 for February in a non-leap year', () => {
    expect(daysInMonth(2021, 2)).toBe(28);
  });

  it('returns 29 for February in a leap year', () => {
    expect(daysInMonth(2020, 2)).toBe(29);
  });

  it('returns 30 for April', () => {
    expect(daysInMonth(2020, 4)).toBe(30);
  });

  it('returns 31 for December', () => {
    expect(daysInMonth(2020, 12)).toBe(31);
  });

  it('handles century non-leap year (1900)', () => {
    expect(daysInMonth(1900, 2)).toBe(28);
  });

  it('handles century leap year (2000)', () => {
    expect(daysInMonth(2000, 2)).toBe(29);
  });
});

describe('getLocalComponents', () => {
  it('extracts all components from a Date', () => {
    // Use a known UTC date and convert to local — we can only assert structure
    const date = new Date(2020, 5, 15, 10, 30, 45, 123); // local time
    const c = getLocalComponents(date);
    expect(c.year).toBe(2020);
    expect(c.month).toBe(6); // 1-indexed
    expect(c.day).toBe(15);
    expect(c.hour).toBe(10);
    expect(c.minute).toBe(30);
    expect(c.second).toBe(45);
    expect(c.millisecond).toBe(123);
  });
});

describe('getTzComponents', () => {
  it('extracts components in UTC', () => {
    const date = new Date(Date.UTC(2020, 0, 15, 10, 30, 45, 123));
    const c = getTzComponents(date, 'UTC');
    expect(c.year).toBe(2020);
    expect(c.month).toBe(1);
    expect(c.day).toBe(15);
    expect(c.hour).toBe(10);
    expect(c.minute).toBe(30);
    expect(c.second).toBe(45);
    expect(c.millisecond).toBe(123);
  });

  it('converts to Asia/Tokyo (UTC+9)', () => {
    // 2020-01-15T20:00:00Z → 2020-01-16T05:00:00 JST
    const date = new Date(Date.UTC(2020, 0, 15, 20, 0, 0, 0));
    const c = getTzComponents(date, 'Asia/Tokyo');
    expect(c.year).toBe(2020);
    expect(c.month).toBe(1);
    expect(c.day).toBe(16);
    expect(c.hour).toBe(5);
    expect(c.minute).toBe(0);
    expect(c.second).toBe(0);
    expect(c.millisecond).toBe(0);
  });

  it('handles midnight correctly (hour 24 → 0)', () => {
    // 2020-01-01T00:00:00Z in UTC should be hour 0
    const date = new Date(Date.UTC(2020, 0, 1, 0, 0, 0, 0));
    const c = getTzComponents(date, 'UTC');
    expect(c.hour).toBe(0);
  });

  it('preserves milliseconds across timezones', () => {
    const date = new Date(Date.UTC(2020, 6, 1, 12, 0, 0, 789));
    const c = getTzComponents(date, 'America/New_York');
    expect(c.millisecond).toBe(789);
  });
});
