export const shieldPlans = {
  free: { name: "Free", price: 0, monthlyClicks: 1_000, activeLinks: 2 },
  starter: { name: "Starter", price: 19, monthlyClicks: 50_000, activeLinks: 15 },
  pro: { name: "Pro", price: 49, monthlyClicks: 250_000, activeLinks: null },
  agency: { name: "Agency", price: 129, monthlyClicks: 1_000_000, activeLinks: null },
} as const;

export type ShieldPlan = keyof typeof shieldPlans;
export const paidShieldPlans = ["starter", "pro", "agency"] as const;
export type PaidShieldPlan = typeof paidShieldPlans[number];

export function isPaidShieldPlan(value: unknown): value is PaidShieldPlan {
  return paidShieldPlans.some((plan) => plan === value);
}

export type ShieldUsage = { plan: ShieldPlan; used: number; limit: number; atLimit: boolean };
