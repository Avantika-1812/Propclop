
export const EMI_ASSUMPTIONS = {
  downPaymentPct: 20, // most banks fund up to 80% of value for loans above ₹75 L
  annualRatePct: 8.5,
  tenureYears: 20,
};

export function estimateEmi(price: number, a = EMI_ASSUMPTIONS): number {
  const principal = price * (1 - a.downPaymentPct / 100);
  const r = a.annualRatePct / 12 / 100;
  const n = a.tenureYears * 12;
  return Math.round((principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
}

export interface LoanBreakdown {
  downPayment: number;
  loanAmount: number;
  emi: number;
  totalInterest: number;
  totalPaid: number;
}

// Everything a buyer needs to judge a home loan at a glance.
export function loanBreakdown(price: number, a = EMI_ASSUMPTIONS): LoanBreakdown {
  const downPayment = Math.round(price * (a.downPaymentPct / 100));
  const loanAmount = price - downPayment;
  if (loanAmount <= 0) return { downPayment: price, loanAmount: 0, emi: 0, totalInterest: 0, totalPaid: price };
  const emi = a.annualRatePct > 0 ? estimateEmi(price, a) : Math.round(loanAmount / (a.tenureYears * 12));
  const totalRepaid = emi * a.tenureYears * 12;
  return { downPayment, loanAmount, emi, totalInterest: Math.max(0, totalRepaid - loanAmount), totalPaid: downPayment + totalRepaid };
}
