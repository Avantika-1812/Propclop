import { supabase } from '../lib/supabaseClient';
import { FinancingCheck } from '../types';

// Standard EMI formula, solved for max loan given a max affordable EMI
function maxLoanForEmi(maxEmi: number, annualRate: number, tenureYears: number): number {
  const monthlyRate = annualRate / 12 / 100;
  const months = tenureYears * 12;
  if (monthlyRate === 0) return Math.round(maxEmi * months);
  const factor = (Math.pow(1 + monthlyRate, months) - 1) / (monthlyRate * Math.pow(1 + monthlyRate, months));
  return Math.round(maxEmi * factor);
}

export interface FinancingInput {
  contact_id?: string;
  monthly_income: number;
  existing_emi: number;
  loan_amount_requested: number;
  tenure_years: number;
  interest_rate: number;
}

export function calculateFinancing(input: FinancingInput) {
  // Common lending rule of thumb: total EMIs (existing + new) shouldn't exceed
  // ~50% of monthly income (FOIR — Fixed Obligation to Income Ratio)
  const maxTotalEmi = input.monthly_income * 0.5;
  const maxNewEmi = Math.max(0, maxTotalEmi - input.existing_emi);
  const maxEligibleLoan = maxLoanForEmi(maxNewEmi, input.interest_rate, input.tenure_years);
  const verdict: 'likely' | 'unlikely' = maxEligibleLoan >= input.loan_amount_requested ? 'likely' : 'unlikely';

  return { maxEligibleLoan, verdict };
}

export async function getFinancingChecks(): Promise<FinancingCheck[]> {
  const { data, error } = await supabase
    .from('financing_checks')
    .select('*, contact:contacts(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as unknown as FinancingCheck[];
}

export async function createFinancingCheck(input: FinancingInput) {
  const { maxEligibleLoan, verdict } = calculateFinancing(input);
  const { data: userData } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from('financing_checks')
    .insert({
      ...input,
      max_eligible_loan: maxEligibleLoan,
      verdict,
      user_id: userData.user!.id,
    })
    .select()
    .single();
  if (error) throw error;
  return data as FinancingCheck;
}

// Tips shown when verdict is "unlikely"
export function getImprovementTips(input: FinancingInput, maxEligibleLoan: number): string[] {
  const tips: string[] = [];
  const shortfall = input.loan_amount_requested - maxEligibleLoan;

  if (input.tenure_years < 25) tips.push('Increase loan tenure to lower the monthly EMI');
  if (shortfall > 0) tips.push(`Consider a property ${Math.round((shortfall / input.loan_amount_requested) * 100)}% below current budget, or add a co-applicant's income`);
  if (input.existing_emi > 0) tips.push('Paying off existing EMIs/loans first will increase eligibility');
  tips.push('A co-applicant (spouse/parent) with steady income can significantly raise eligibility');

  return tips;
}
