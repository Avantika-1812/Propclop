import type { Lead, LeadStatus } from '../types';

export type Urgency = 'fresh' | 'due' | 'overdue';
const DUE_AFTER_MIN = 60;
const OVERDUE_AFTER_MIN = 24 * 60;

export function waitingTime(createdAt: string, now: number = Date.now()): { label: string; urgency: Urgency; minutes: number } {
  const minutes = Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 60_000));
  const urgency: Urgency = minutes >= OVERDUE_AFTER_MIN ? 'overdue' : minutes >= DUE_AFTER_MIN ? 'due' : 'fresh';
  let label: string;
  if (minutes < 1) label = 'just now';
  else if (minutes < 60) label = `${minutes} min`;
  else if (minutes < 24 * 60) label = `${Math.floor(minutes / 60)} h`;
  else label = `${Math.floor(minutes / (24 * 60))} d`;
  return { label, urgency, minutes };
}

const STATUS_ORDER: Record<LeadStatus, number> = { new: 0, contacted: 1, qualified: 2, closed: 3 };

// Inbox order: unanswered leads first, oldest of those at the top (most at risk),
// then everything else newest first.
export function sortLeadsForInbox<T extends Pick<Lead, 'status' | 'created_at'>>(leads: T[]): T[] {
  return [...leads].sort((a, b) => {
    const byStatus = (a.status === 'new' ? 0 : 1) - (b.status === 'new' ? 0 : 1);
    if (byStatus !== 0) return byStatus;
    const at = new Date(a.created_at).getTime();
    const bt = new Date(b.created_at).getTime();
    if (a.status === 'new') return at - bt;
    return STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || bt - at;
  });
}
