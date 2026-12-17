import { describe, expect, it } from 'vitest';
import { estimateEmi, loanBreakdown } from './finance';

describe('estimateEmi', () => {
  it('matches the standard reducing-balance EMI formula', () => {
    // ₹2.85 Cr home, 20% down → ₹2.28 Cr loan at 8.5% for 20 years.
    expect(estimateEmi(2_85_00_000)).toBe(197_864);
  });

  it('scales linearly with price', () => {
    const a = estimateEmi(50_00_000);
    const b = estimateEmi(1_00_00_000);
    expect(Math.abs(b - 2 * a)).toBeLessThanOrEqual(1);
  });

  it('respects custom assumptions', () => {
    // No down payment, 12% annual (1%/month), 1 year: EMI on ₹1,20,000 ≈ ₹10,662.
    expect(estimateEmi(1_20_000, { downPaymentPct: 0, annualRatePct: 12, tenureYears: 1 })).toBe(10_662);
  });

  it('is never more than the loan amount per month', () => {
    const price = 80_00_000;
    expect(estimateEmi(price)).toBeLessThan(price * 0.8);
  });
});

describe('loanBreakdown', () => {
  it('splits price into down payment and loan, and totals the interest', () => {
    const b = loanBreakdown(1_00_00_000, { downPaymentPct: 20, annualRatePct: 8.5, tenureYears: 20 });
    expect(b.downPayment).toBe(20_00_000);
    expect(b.loanAmount).toBe(80_00_000);
    expect(b.emi).toBe(estimateEmi(1_00_00_000));
    expect(b.totalInterest).toBe(b.emi * 240 - 80_00_000);
    expect(b.totalPaid).toBe(20_00_000 + b.emi * 240);
  });

  it('handles paying fully in cash', () => {
    const b = loanBreakdown(50_00_000, { downPaymentPct: 100, annualRatePct: 8.5, tenureYears: 20 });
    expect(b).toEqual({ downPayment: 50_00_000, loanAmount: 0, emi: 0, totalInterest: 0, totalPaid: 50_00_000 });
  });

  it('does not divide by zero at a 0% rate', () => {
    const b = loanBreakdown(12_00_000, { downPaymentPct: 0, annualRatePct: 0, tenureYears: 1 });
    expect(b.emi).toBe(1_00_000);
    expect(b.totalInterest).toBe(0);
  });

  it('a longer tenure lowers the EMI but raises total interest', () => {
    const short = loanBreakdown(80_00_000, { downPaymentPct: 20, annualRatePct: 9, tenureYears: 10 });
    const long = loanBreakdown(80_00_000, { downPaymentPct: 20, annualRatePct: 9, tenureYears: 30 });
    expect(long.emi).toBeLessThan(short.emi);
    expect(long.totalInterest).toBeGreaterThan(short.totalInterest);
  });
});
