// Pipeline simulation. Items leave one at a time at the Throughput, oldest first,
// and a new one enters whenever there is room under the WIP. Cycle Time is never
// an input: it is the age items turn out to have when they leave.
// Pure: durations are in days, progress goes from 0 (entry) to 1 (exit).

// Simulated days per real second, slowest first.
const PACES = [
  { per: "hour", daysPerSecond: 1 / 24 },
  { per: "sixHours", daysPerSecond: 1 / 4 },
  { per: "day", daysPerSecond: 1 },
  { per: "week", daysPerSecond: 7 },
  { per: "month", daysPerSecond: 30 },
];
const MAX_EXITS_PER_SECOND = 2;
const EPSILON = 1e-9;

/** The fastest pace that stays readable. It depends on Throughput only, so more WIP visibly slows items down. */
export function paceFor(throughputPerDay) {
  const readable = PACES.filter((p) => p.daysPerSecond * throughputPerDay <= MAX_EXITS_PER_SECOND + EPSILON);
  return readable.at(-1) ?? PACES[0];
}

/** A pipeline already running at a steady state. Items are ordered oldest first. */
export function startPipeline({ wip, throughputPerDay }) {
  const items = Array.from({ length: wip }, (_, rank) => {
    const ahead = wip - 1 - rank;
    return { id: rank, age: ahead / throughputPerDay, progress: ahead / wip };
  });
  // exitPhase: how far the system is towards its next exit, from 0 to 1.
  return { items, nextId: wip, exitPhase: 0, completed: 0, lastCycleTime: null };
}

/** Moves the pipeline forward by `days`. Lowering `wip` stops new items from entering; none is ever dropped. */
export function advance(state, { wip, throughputPerDay }, days) {
  let { items, nextId, exitPhase, completed, lastCycleTime } = state;
  const admit = () => {
    while (items.length < wip) items = [...items, { id: nextId++, age: 0, progress: 0 }];
  };

  admit();
  let left = days;
  while (left > EPSILON) {
    const step = Math.min(left, (1 - exitPhase) / throughputPerDay);
    items = items.map((item, rank) => {
      const daysToExit = (rank + 1 - exitPhase) / throughputPerDay;
      return {
        ...item,
        age: item.age + step,
        progress: item.progress + (1 - item.progress) * (step / daysToExit),
      };
    });
    exitPhase += step * throughputPerDay;
    left -= step;
    if (exitPhase > 1 - EPSILON) {
      const [done, ...rest] = items;
      items = rest;
      completed += 1;
      lastCycleTime = done.age;
      exitPhase = 0;
      admit();
    }
  }
  return { items, nextId, exitPhase, completed, lastCycleTime };
}

const SETTLED_WITHIN_DAYS = 0.06;
const SETTLED_WITHIN_RATIO = 0.03;

/** Whether the last Cycle Time has caught up with the one WIP and Throughput now imply: "rising", "falling" or "settled". */
export function lagOf({ items, exitPhase, lastCycleTime }, { wip, throughputPerDay }) {
  const forecast = wip / throughputPerDay;
  // Before any exit, the oldest item says what the next Cycle Time will be.
  const gap = forecast - (lastCycleTime ?? items[0].age + (1 - exitPhase) / throughputPerDay);
  const excess = items.length > wip; // still draining, whatever the last exit says
  const tolerance = Math.max(SETTLED_WITHIN_DAYS, forecast * SETTLED_WITHIN_RATIO);
  if (!excess && Math.abs(gap) <= tolerance) return "settled";
  return gap > tolerance ? "rising" : "falling";
}
