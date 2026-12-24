import { describe, expect, it } from "vitest";
import { advance, paceFor, startPipeline } from "./pipeline";

// Runs in small steps, as the animation does.
function run(state, settings, days, step = 0.05) {
  for (let i = 0; i < Math.round(days / step); i++) state = advance(state, settings, step);
  return state;
}

describe("a stable system", () => {
  const settings = { wip: 8, throughputPerDay: 4 };

  it("starts full, spread from entry to exit, with nothing done yet", () => {
    const { items, completed, lastCycleTime } = startPipeline(settings);
    expect(items.map((i) => i.progress)).toEqual([0.875, 0.75, 0.625, 0.5, 0.375, 0.25, 0.125, 0]);
    expect(completed).toBe(0);
    expect(lastCycleTime).toBeNull();
  });

  it("finishes items at the Throughput, one at a time", () => {
    let state = startPipeline(settings);
    for (let i = 0; i < 200; i++) {
      const next = advance(state, settings, 0.05);
      expect(next.completed - state.completed).toBeLessThanOrEqual(1);
      state = next;
    }
    expect(state.completed).toBe(40); // 10 days at 4 per day
  });

  it("finishes each item at an age of WIP / Throughput", () => {
    expect(run(startPipeline(settings), settings, 0.25).lastCycleTime).toBeCloseTo(2);
    expect(run(startPipeline(settings), settings, 10).lastCycleTime).toBeCloseTo(2);
  });
});

describe("progress", () => {
  it("is steady in a stable system", () => {
    const settings = { wip: 8, throughputPerDay: 4 };
    const { items } = run(startPipeline(settings), settings, 5.1);
    for (const item of items) expect(item.progress).toBeCloseTo(item.age / 2);
  });

  it("never goes backwards, whatever the settings become", () => {
    let state = startPipeline({ wip: 8, throughputPerDay: 4 });
    const changes = [{ wip: 28, throughputPerDay: 4 }, { wip: 28, throughputPerDay: 1 }, { wip: 3, throughputPerDay: 1 }, { wip: 10, throughputPerDay: 30 }];
    for (const settings of changes) {
      for (let i = 0; i < 60; i++) {
        const before = new Map(state.items.map((item) => [item.id, item.progress]));
        state = advance(state, settings, 0.05);
        for (const { id, progress } of state.items) {
          expect(progress).toBeGreaterThanOrEqual(before.get(id) ?? 0);
          expect(progress).toBeLessThanOrEqual(1);
        }
      }
    }
  });
});

describe("changing WIP", () => {
  it("raises Cycle Time gradually, up to the new WIP / Throughput", () => {
    let state = run(startPipeline({ wip: 8, throughputPerDay: 4 }), { wip: 8, throughputPerDay: 4 }, 3);
    const more = { wip: 28, throughputPerDay: 4 };
    state = run(state, more, 1);
    expect(state.items).toHaveLength(28);
    expect(state.lastCycleTime).toBeCloseTo(2);
    state = run(state, more, 20);
    expect(state.lastCycleTime).toBeCloseTo(7);
  });

  it("stops starting items when lowered, and finishes every one in progress", () => {
    const before = startPipeline({ wip: 28, throughputPerDay: 4 });
    const less = { wip: 8, throughputPerDay: 4 };
    const ids = before.items.map((item) => item.id);

    const during = run(before, less, 2);
    expect(during.completed).toBe(8);
    expect(during.items.map((item) => item.id)).toEqual(ids.slice(8));

    const after = run(before, less, 5);
    expect(after.items).toHaveLength(8);
    expect(after.completed).toBe(20);
    expect(run(before, less, 20).lastCycleTime).toBeCloseTo(2);
  });
});

describe("pace", () => {
  it("is the fastest one with at most 2 exits per second", () => {
    expect(paceFor(30).per).toBe("hour");
    expect(paceFor(4).per).toBe("sixHours");
    expect(paceFor(2).per).toBe("day");
    expect(paceFor(2 / 7).per).toBe("week");
    expect(paceFor(1 / 30).per).toBe("month");
  });
});
