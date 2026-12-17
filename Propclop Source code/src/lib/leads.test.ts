import { describe, expect, it } from 'vitest';
import { sortLeadsForInbox, waitingTime } from './leads';

const NOW = new Date('2026-11-15T12:00:00Z').getTime();
const ago = (min: number) => new Date(NOW - min * 60_000).toISOString();

describe('waitingTime', () => {
  it.each([
    [0, 'just now', 'fresh'],
    [5, '5 min', 'fresh'],
    [59, '59 min', 'fresh'],
    [60, '1 h', 'due'],
    [23 * 60 + 59, '23 h', 'due'],
    [24 * 60, '1 d', 'overdue'],
    [3 * 24 * 60, '3 d', 'overdue'],
  ])('%i minutes → "%s" (%s)', (min, label, urgency) => {
    const w = waitingTime(ago(min), NOW);
    expect(w.label).toBe(label);
    expect(w.urgency).toBe(urgency);
  });

  it('treats clock skew (future timestamps) as just now', () => {
    expect(waitingTime(ago(-5), NOW).label).toBe('just now');
  });
});

describe('sortLeadsForInbox', () => {
  it('puts unanswered leads first, oldest at the top, then the rest newest first', () => {
    const leads = [
      { id: 'contacted-recent', status: 'contacted' as const, created_at: ago(10) },
      { id: 'new-recent', status: 'new' as const, created_at: ago(5) },
      { id: 'closed-old', status: 'closed' as const, created_at: ago(5000) },
      { id: 'new-old', status: 'new' as const, created_at: ago(300) },
      { id: 'qualified', status: 'qualified' as const, created_at: ago(20) },
    ];
    expect(sortLeadsForInbox(leads).map((l) => l.id)).toEqual([
      'new-old', 'new-recent', 'contacted-recent', 'qualified', 'closed-old',
    ]);
  });
});
