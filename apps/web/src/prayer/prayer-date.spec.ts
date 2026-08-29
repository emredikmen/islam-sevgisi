import { addLocalDays, browserTimezone, localDate } from './prayer-date';

describe('prayer date helpers', () => {
  it('uses local calendar fields instead of the UTC date', () => {
    const boundary = { getFullYear: () => 2026, getMonth: () => 7, getDate: () => 30 } as Date;
    expect(localDate(boundary)).toBe('2026-08-30');
  });
  it('adds local days across month boundaries', () => expect(localDate(addLocalDays(new Date(2026, 7, 29, 23, 30), 6))).toBe('2026-09-04'));
  it('uses a browser IANA timezone with a UTC fallback', () => expect(browserTimezone()).toMatch(/^[A-Za-z_]+(?:\/[A-Za-z_+-]+)*$/u));
});
