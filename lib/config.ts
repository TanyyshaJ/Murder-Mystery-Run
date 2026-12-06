/** Product-wide settings. Rename the product here (or via NEXT_PUBLIC_BRAND_NAME) once the name is final. */
export const BRAND = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || "Mystery Run",
  tagline: "Run the laps. Unlock the evidence. Name the killer.",
};

export const PLANS = {
  small: { id: "small", label: "Small", teams: 15, price: 1499 },
  large: { id: "large", label: "Large", teams: 40, price: 2999 },
} as const;
export type PlanId = keyof typeof PLANS;

export const INCLUDED_CASES = 3;
export const EXTRA_CASE_PRICE = 299;
export const CHAPTERS = 5;

export const POINTS = { killer: 50, motive: 20, evidence: 10, egg: 5 };

export function eventPrice(plan: PlanId, caseCount: number) {
  return PLANS[plan].price + Math.max(0, caseCount - INCLUDED_CASES) * EXTRA_CASE_PRICE;
}

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
