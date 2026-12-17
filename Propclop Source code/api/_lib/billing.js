
export function extendFrom(currentEnd, days, now = new Date()) {
  const current = currentEnd ? new Date(currentEnd) : null;
  const base = current && current.getTime() > now.getTime() ? current : now;
  const next = new Date(base.getTime());
  next.setDate(next.getDate() + days);
  return next;
}
