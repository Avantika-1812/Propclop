export const VISIT_SLOTS = ['Morning (9–12)', 'Afternoon (12–4)', 'Evening (4–7)'] as const;

// The next `count` days starting tomorrow, as { value: 'YYYY-MM-DD', label: 'Sat, 22 Nov' }.
export function upcomingVisitDays(now: Date = new Date(), count = 7): { value: string; label: string }[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1 + i);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    return { value, label };
  });
}

export function composeInquiryMessage(message: string, visitLabel?: string, slot?: string): string {
  const text = message.trim();
  if (!visitLabel) return text;
  const visit = `Preferred visit: ${visitLabel}${slot ? `, ${slot}` : ''}`;
  return text ? `${visit}\n${text}` : visit;
}
