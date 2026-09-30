export type ProPlanKey = "monthly" | "six_month" | "yearly";

export type ProPlan = {
  name: string;
  price: string;
  perMonth: string | null;
};

/** Names and prices for the one Pro tier. Screens read this instead of hardcoding amounts. */
export const PRO_PLANS: Record<ProPlanKey, ProPlan> = {
  yearly: { name: "Yearly", price: "$25/year", perMonth: "$2.08/mo" },
  six_month: { name: "6 months", price: "$15 every 6 months", perMonth: "$2.50/mo" },
  monthly: { name: "Monthly", price: "$2.99/month", perMonth: null },
};
