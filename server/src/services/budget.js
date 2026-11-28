// All budget math lives here (server side) – the client only renders the result.
const round = (n) => Math.round(n * 100) / 100;

export function computeBudget(trip) {
  const acts = trip.activities || [];
  const estimated = acts.reduce((s, a) => s + (a.estimatedCost || 0), 0);
  const actual = acts.reduce((s, a) => s + (a.actualCost ?? 0), 0);
  // "committed" = real spend where known, otherwise the estimate
  const committed = acts.reduce((s, a) => s + (a.actualCost ?? a.estimatedCost ?? 0), 0);
  const budget = trip.budget || 0;
  const percentUsed = budget > 0 ? (committed / budget) * 100 : 0;
  const remaining = budget - committed;

  let status = 'ok';
  if (budget > 0 && percentUsed > 100) status = 'over';
  else if (percentUsed >= 80) status = 'warning';

  const perDay = {};
  for (const a of acts) {
    const d = (perDay[a.date] ||= { estimated: 0, actual: 0 });
    d.estimated += a.estimatedCost || 0;
    d.actual += a.actualCost ?? 0;
  }
  for (const d of Object.values(perDay)) { d.estimated = round(d.estimated); d.actual = round(d.actual); }

  const spentActs = acts.filter((a) => a.actualCost != null);
  return {
    budget: round(budget),
    estimated: round(estimated),
    actual: round(actual),
    committed: round(committed),
    remaining: round(remaining),
    percentUsed: round(percentUsed),
    barPercent: Math.min(100, round(percentUsed)),
    variance: round(actual - spentActs.reduce((s, a) => s + a.estimatedCost, 0)),
    status,
    perDay,
  };
}
