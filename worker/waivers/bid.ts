import type { Entry } from "./entries";

export function suggestFaabBid(
  entry: Entry,
  remaining: number | null,
  budget: number | null,
  rankIndex: number,
): number | null {
  if (remaining == null || remaining <= 0) return null;
  const need = entry.need || 0;
  const score = entry.score || 0;
  const owned = entry.owned;
  const proj = entry.proj;
  const budgetValue = budget ?? remaining;
  let rate = 0.18 + 0.06 * Math.min(need, 1);
  if (rankIndex === 0) rate += 0.04;
  else if (rankIndex === 1) rate += 0.02;
  const t24 = entry.trend24 || 0;
  const t72 = entry.trend72 || 0;
  if (t72 && t24 && t72 >= Math.max(t24 * 2, t24 + 50)) rate += 0.02;
  rate = Math.min(rate, 0.28);

  let bid100: number;
  if (owned != null && owned > 0 && proj != null && proj >= 3) {
    bid100 = owned * rate;
  } else {
    bid100 = 1.5 + 3 * Math.min(score, 1.2) + 2 * need;
    if (proj != null) bid100 += Math.min(Math.max(proj, 0), 15) * 0.15;
    if (rankIndex === 0) bid100 += 1.5;
    else if (rankIndex === 1) bid100 += 0.75;
  }

  let scale = 1;
  if (budgetValue <= 100) scale = budgetValue / 100;
  else if (budgetValue <= 200) scale = Math.sqrt(budgetValue / 100);

  let bid = Math.trunc(Math.round(bid100 * scale));
  const capPct = rankIndex === 0 ? 0.15 : 0.12;
  bid = Math.min(bid, Math.max(1, Math.trunc(remaining * capPct)));
  bid = Math.max(1, Math.min(bid, remaining));
  if (bid >= remaining && remaining > 1 && rankIndex > 0) bid = remaining - 1;
  return bid;
}

export function bidForAdd(suggested: number | null, remaining: number): number | null {
  if (suggested == null || remaining <= 0) return null;
  return Math.max(1, Math.min(suggested, remaining));
}
