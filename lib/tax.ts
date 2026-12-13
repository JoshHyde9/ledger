import type { Aside, Settings } from './types';

// 2026-27 resident rates: [income over, tax on income up to that point, rate on the excess]
const brackets: [number, number, number][] = [[18200, 0, 0.15], [45000, 4020, 0.3], [135000, 31020, 0.37], [190000, 51370, 0.45]];

// Income tax plus 2% Medicare levy. Offsets (e.g. LITO) and deductions are ignored, so this is a guide only.
export function estimateTax(profit: number) {
  if (profit <= 0) return 0;
  let tax = 0;
  for (const [from, base, rate] of brackets) if (profit > from) tax = base + (profit - from) * rate;
  return tax + profit * 0.02;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
export const asideTotal = (a: Aside) => a.gst + a.tax + a.super;

// gstShare = GST as a fraction of the payment. Tax and super apply to the payment excluding GST.
export function calcAside(label: string, amount: number, gstShare: number, s: Settings): Aside {
  const income = amount - amount * gstShare;
  return {
    label, amount, gst: s.gstRegistered ? r2(amount * gstShare) : 0,
    tax: r2(income * s.taxRate / 100), super: r2(income * s.superRate / 100), taxRate: s.taxRate, superRate: s.superRate,
  };
}
