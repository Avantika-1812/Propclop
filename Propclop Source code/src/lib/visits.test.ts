import { describe, expect, it } from 'vitest';
import { composeInquiryMessage, upcomingVisitDays } from './visits';

describe('upcomingVisitDays', () => {
  it('offers the next 7 days starting tomorrow', () => {
    const days = upcomingVisitDays(new Date(2026, 10, 15, 22, 30)); // 15 Nov, late evening
    expect(days).toHaveLength(7);
    expect(days[0].value).toBe('2026-11-16');
    expect(days[6].value).toBe('2026-11-22');
  });

  it('rolls over month ends', () => {
    const days = upcomingVisitDays(new Date(2026, 10, 29), 3);
    expect(days.map((d) => d.value)).toEqual(['2026-11-30', '2026-12-01', '2026-12-02']);
  });

  it('labels days in a short Indian format', () => {
    expect(upcomingVisitDays(new Date(2026, 10, 15), 1)[0].label).toMatch(/16 Nov/);
  });
});

describe('composeInquiryMessage', () => {
  it('leaves the message alone when no visit is chosen', () => {
    expect(composeInquiryMessage('  Is parking included? ')).toBe('Is parking included?');
  });

  it('puts the preferred slot first', () => {
    expect(composeInquiryMessage('Is parking included?', 'Sat, 21 Nov', 'Morning (9–12)'))
      .toBe('Preferred visit: Sat, 21 Nov, Morning (9–12)\nIs parking included?');
  });

  it('works with a day but no slot, and with no message', () => {
    expect(composeInquiryMessage('', 'Sun, 22 Nov')).toBe('Preferred visit: Sun, 22 Nov');
  });
});
