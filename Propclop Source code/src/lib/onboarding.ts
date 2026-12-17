export interface BrokerSetupState {
  hasPhone: boolean;
  /** null when the RERA column doesn't exist yet (phase14 not run) — the step is then skipped. */
  hasRera: boolean | null;
  propertyCount: number;
  liveListingCount: number;
  contactCount: number;
  dealCount: number;
}

export type SetupAction = 'account' | 'properties' | 'contacts' | 'deals';

export interface SetupStep {
  key: string;
  label: string;
  hint: string;
  done: boolean;
  action: SetupAction;
}

export function brokerSetupSteps(s: BrokerSetupState): SetupStep[] {
  const steps: SetupStep[] = [
    {
      key: 'phone',
      label: 'Add your mobile number',
      hint: 'Buyers reach you on WhatsApp straight from your listings.',
      done: s.hasPhone,
      action: 'account',
    },
  ];
  if (s.hasRera !== null) {
    steps.push({
      key: 'rera',
      label: 'Add your RERA registration number',
      hint: 'Shown on your profile and listings — buyers trust registered agents.',
      done: s.hasRera,
      action: 'account',
    });
  }
  steps.push(
    {
      key: 'property',
      label: 'Add your first property',
      hint: 'Photos, price and details — kept private until you choose to publish.',
      done: s.propertyCount > 0,
      action: 'properties',
    },
    {
      key: 'live',
      label: 'Publish a listing on propclop search',
      hint: 'Tick "List publicly"; it goes live once propclop has reviewed it.',
      done: s.liveListingCount > 0,
      action: 'properties',
    },
    {
      key: 'contact',
      label: 'Add a client to your contacts',
      hint: 'Track buyers, sellers and investors with notes and follow-ups.',
      done: s.contactCount > 0,
      action: 'contacts',
    },
    {
      key: 'deal',
      label: 'Log your first deal',
      hint: 'Move it from inquiry to closing and see your expected commission.',
      done: s.dealCount > 0,
      action: 'deals',
    }
  );
  return steps;
}

export function setupProgress(steps: SetupStep[]): { done: number; total: number; complete: boolean } {
  const done = steps.filter((s) => s.done).length;
  return { done, total: steps.length, complete: done === steps.length };
}
