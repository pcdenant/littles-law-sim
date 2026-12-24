import { describe, expect, it } from "vitest";
import { perDay, readFlow } from "./flow";

describe("Cycle Time", () => {
  it("is WIP divided by Throughput, in the displayed Time Unit", () => {
    const system = { wip: 28, throughputPerDay: 4, targetDays: null };
    expect(readFlow({ ...system, unit: "day" }).cycleTime).toBeCloseTo(7);
    expect(readFlow({ ...system, unit: "week" }).cycleTime).toBeCloseTo(1);
    expect(readFlow({ ...system, unit: "month" }).cycleTime).toBeCloseTo(0.2333, 4);
  });
});

describe("Throughput", () => {
  it("is the same system whatever the Time Unit", () => {
    const system = { wip: 8, throughputPerDay: 4, targetDays: null };
    expect(readFlow({ ...system, unit: "week" }).throughput).toBeCloseTo(28);
    expect(readFlow({ ...system, unit: "month" }).throughput).toBeCloseTo(120);
  });

  it("survives a round trip from month to day without rounding", () => {
    const throughputPerDay = perDay(1, "month");
    const read = (unit) => readFlow({ wip: 8, throughputPerDay, targetDays: null, unit });
    expect(read("day").throughput).toBeCloseTo(0.0333, 4);
    expect(read("month").throughput).toBeCloseTo(1);
  });

  it("comes with its equivalents in the other Time Units", () => {
    const { equivalents } = readFlow({ wip: 28, throughputPerDay: 4, targetDays: null, unit: "week" });
    expect(equivalents.map((e) => e.unit)).toEqual(["day", "month"]);
    expect(equivalents[0].throughput).toBeCloseTo(4);
    expect(equivalents[0].cycleTime).toBeCloseTo(7);
    expect(equivalents[1].throughput).toBeCloseTo(120);
  });
});

describe("Target Cycle Time", () => {
  const verdict = (wip, targetDays, unit = "day", throughputPerDay = 4) =>
    readFlow({ wip, throughputPerDay, targetDays, unit }).verdict;

  it("gives no verdict until the user sets a target", () => {
    expect(verdict(8, null)).toEqual({ status: "none" });
  });

  it("is met up to the maximum WIP, included", () => {
    expect(verdict(8, 5)).toEqual({ status: "met", maxWip: 20 });
    expect(verdict(20, 5)).toEqual({ status: "met", maxWip: 20 });
  });

  it("is missed above the maximum WIP, and says how many items to remove", () => {
    expect(verdict(28, 5)).toEqual({ status: "missed", maxWip: 20, excess: 8 });
  });

  it("is out of reach when a single item already takes too long", () => {
    expect(verdict(1, 0.1)).toEqual({ status: "unreachable" });
  });

  it("gives the same verdict in every Time Unit", () => {
    for (const unit of ["day", "week", "month"]) {
      expect(verdict(28, 5, unit)).toEqual({ status: "missed", maxWip: 20, excess: 8 });
    }
  });

  it("stays in Days when Throughput is given per month", () => {
    const monthly = perDay(30, "month");
    expect(verdict(10, 10, "month", monthly)).toEqual({ status: "met", maxWip: 10 });
    expect(verdict(12, 10, "month", monthly)).toEqual({ status: "missed", maxWip: 10, excess: 2 });
    expect(readFlow({ wip: 12, throughputPerDay: monthly, targetDays: 10, unit: "month" }).cycleTimeDays).toBeCloseTo(12);
  });

  it("is met when Cycle Time equals the target, for every slider setting", () => {
    const DAYS = { day: 1, week: 7, month: 30 };
    const wrong = [];
    for (const unit of ["day", "week", "month"]) {
      for (let throughput = 1; throughput <= 120; throughput++) {
        for (let wip = 1; wip <= 30; wip++) {
          const { status } = verdict(wip, (wip * DAYS[unit]) / throughput, unit, perDay(throughput, unit));
          if (status !== "met") wrong.push({ unit, throughput, wip, status });
        }
      }
    }
    expect(wrong).toEqual([]);
  });
});
