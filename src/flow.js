// Little's Law model: WIP = Throughput × Cycle Time.
// Throughput is held per day and durations in days, so changing the Time Unit
// only changes how the system is expressed, never the system itself.

const DAYS_PER = { day: 1, week: 7, month: 30 };

export const perDay = (throughput, unit) => throughput / DAYS_PER[unit];
export const inDays = (duration, unit) => duration * DAYS_PER[unit];

function judge(wip, throughputPerDay, targetDays) {
  if (targetDays === null) return { status: "none" };
  // The epsilon absorbs float noise from unit conversion (19.999999… is 20 items).
  const maxWip = Math.floor(throughputPerDay * targetDays + 1e-9);
  if (maxWip < 1) return { status: "unreachable" };
  if (wip <= maxWip) return { status: "met", maxWip };
  return { status: "missed", maxWip, excess: wip - maxWip };
}

/**
 * Reads a system in the displayed Time Unit.
 * `throughputPerDay` must be above 0; `targetDays` is null until the user sets a target.
 */
export function readFlow({ wip, throughputPerDay, targetDays, unit }) {
  const cycleTimeDays = wip / throughputPerDay;
  const expressIn = (u) => ({
    unit: u,
    throughput: throughputPerDay * DAYS_PER[u],
    cycleTime: cycleTimeDays / DAYS_PER[u],
  });

  return {
    ...expressIn(unit),
    cycleTimeDays,
    target: targetDays === null ? null : targetDays / DAYS_PER[unit],
    equivalents: Object.keys(DAYS_PER).filter((u) => u !== unit).map(expressIn),
    verdict: judge(wip, throughputPerDay, targetDays),
  };
}
