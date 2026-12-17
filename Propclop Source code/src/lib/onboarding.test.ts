import { describe, expect, it } from 'vitest';
import { brokerSetupSteps, setupProgress } from './onboarding';

const fresh = { hasPhone: false, hasRera: false, propertyCount: 0, liveListingCount: 0, contactCount: 0, dealCount: 0 };

describe('brokerSetupSteps', () => {
  it('starts with everything to do', () => {
    const steps = brokerSetupSteps(fresh);
    expect(steps.map((s) => s.key)).toEqual(['phone', 'rera', 'property', 'live', 'contact', 'deal']);
    expect(setupProgress(steps)).toEqual({ done: 0, total: 6, complete: false });
  });

  it('skips the RERA step until the column exists', () => {
    const steps = brokerSetupSteps({ ...fresh, hasRera: null });
    expect(steps.map((s) => s.key)).not.toContain('rera');
    expect(steps).toHaveLength(5);
  });

  it('ticks steps off from real data', () => {
    const steps = brokerSetupSteps({ ...fresh, hasPhone: true, propertyCount: 3, liveListingCount: 0 });
    const done = Object.fromEntries(steps.map((s) => [s.key, s.done]));
    expect(done).toMatchObject({ phone: true, property: true, live: false, contact: false });
    expect(setupProgress(steps).done).toBe(2);
  });

  it('is complete when every step is done', () => {
    const steps = brokerSetupSteps({ hasPhone: true, hasRera: true, propertyCount: 1, liveListingCount: 1, contactCount: 1, dealCount: 1 });
    expect(setupProgress(steps).complete).toBe(true);
  });
});
