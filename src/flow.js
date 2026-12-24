// Little's Law model: WIP = Throughput × Cycle Time.
// Throughput is held per day and durations in days, so changing the Time Unit
// only changes how the system is expressed, never the system itself.

// Upper bounds of the settings: orders of magnitude for one busy team or a few
// small ones. Throughput is bounded per day so that every Time Unit has the same range.
export const MAX_WIP = 60;
export const MAX_THROUGHPUT_PER_DAY = 10;

const DAYS_PER = { day: 1, week: 7, month: 30 };

export const perDay = (throughput, unit) => throughput / DAYS_PER[unit];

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
 * `throughputPerDay` must be above 0; `targetDays` is null when there is no target.
 * The target stays in days whatever the displayed Time Unit.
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
    equivalents: Object.keys(DAYS_PER).filter((u) => u !== unit).map(expressIn),
    verdict: judge(wip, throughputPerDay, targetDays),
  };
}
