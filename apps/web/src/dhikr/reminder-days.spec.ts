import { daysToMask, maskToDays, REMINDER_DAYS } from './reminder-days';

describe('Dhikr reminder weekday conversion', () => {
  it.each(REMINDER_DAYS.map((day, index) => [day, index] as const))('maps %s to backend bit %s', (day, index) => { expect(daysToMask([day])).toBe(1 << index); expect(maskToDays(1 << index)).toEqual([day]); });
  it('round-trips combinations in Monday-to-Sunday order', () => { const days = ['MONDAY', 'WEDNESDAY', 'SUNDAY'] as const; expect(daysToMask([...days])).toBe(69); expect(maskToDays(69)).toEqual(days); expect(maskToDays(127)).toEqual(REMINDER_DAYS); });
});
