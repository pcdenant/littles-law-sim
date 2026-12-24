import { useState, useEffect } from "react";
import { MAX_THROUGHPUT_PER_DAY, MAX_WIP, perDay, readFlow } from "./flow";
import { advance, lagOf, paceFor, startPipeline } from "./pipeline";
import "./App.css";

// ─── i18n ────────────────────────────────────────────────
const I18N = {
  fr: {
    title: "Loi de Little",
    formula: "WIP = Throughput × Cycle Time",
    langGroup: "Langue", unitGroup: "Unité de temps",
    units: { day: "Jours", week: "Semaines", month: "Mois" },
    wipUnit: "items en cours",
    perUnit: { day: "items par jour", week: "items par semaine", month: "items par mois" },
    forecastLabel: "Cycle Time prévu",
    duration: (n, unit) => ({ day: n >= 2 ? "jours" : "jour", week: n >= 2 ? "semaines" : "semaine", month: "mois" })[unit],
    targetLabel: "Cible (jours)", targetExample: "Exemple, à remplacer",
    verdictNone: ["Quel Cycle Time est acceptable ?", "Saisir une cible pour obtenir un diagnostic."],
    verdictMet: (ct, maxWip) => ["Cible tenue", `Cycle Time prévu : ${ct}. À ce débit, le WIP peut monter jusqu'à ${maxWip} item${maxWip > 1 ? "s" : ""}.`],
    verdictMissed: (ct, target, excess) => [`Retirer ${excess} item${excess > 1 ? "s" : ""} du WIP`, `Cible dépassée. Cycle Time prévu : ${ct}. Cible : ${target}.`],
    verdictUnreachable: ["Cible hors d'atteinte à ce débit", "Même avec 1 seul item en cours."],
    forecast: "Prévu", lastItem: "Dernier item sorti",
    lag: {
      rising: "L'effet arrive : les items entrés avant sortent d'abord.",
      falling: "La baisse arrive : les items entrés avant sortent d'abord.",
      settled: "L'effet est visible : le réel a rejoint le prévu.",
    },
    replay: "Rejouer 8 → 24", pause: "Pause", resume: "Reprendre",
    entry: "Entrée", done: (n) => `${n} item${n > 1 ? "s" : ""} terminé${n > 1 ? "s" : ""}`,
    legendTarget: "Chiffre : âge en jours. De crème à rouge à l'approche de la cible.",
    legendNoTarget: "Chiffre : âge en jours. Saisir une cible pour activer les couleurs.",
    paces: { hour: "1 seconde = 1 heure", sixHours: "1 seconde = 6 heures", day: "1 seconde = 1 jour", week: "1 seconde = 1 semaine", month: "1 seconde = 1 mois" },
    equivalents: "Équivalences :", and: "et",
    per: { day: "/jour", week: "/semaine", month: "/mois" },
    coachingBtn: "Pourquoi c'est utile en coaching",
    coaching: [
      <>Si le <strong>Throughput</strong> ne change pas, augmenter le <strong>WIP</strong> augmente mécaniquement le <strong>Cycle Time</strong>.</>,
      "Plus d'items en parallèle = chaque item prend plus longtemps. Toujours.",
      <>Le levier le plus rapide pour améliorer la prévisibilité : <strong>réduire le WIP</strong>.</>,
      "Quand un manager demande « pourquoi c'est si long ? », la réponse est presque toujours : trop d'items en cours en même temps.",
    ],
    credit: ["Un outil", "par"],
  },
  en: {
    title: "Little's Law",
    formula: "WIP = Throughput × Cycle Time",
    langGroup: "Language", unitGroup: "Time unit",
    units: { day: "Days", week: "Weeks", month: "Months" },
    wipUnit: "items in progress",
    perUnit: { day: "items per day", week: "items per week", month: "items per month" },
    forecastLabel: "Expected Cycle Time",
    duration: (n, unit) => (n === 1 ? unit : `${unit}s`),
    targetLabel: "Target (days)", targetExample: "Example, replace it",
    verdictNone: ["What Cycle Time is acceptable?", "Set a target to get a diagnosis."],
    verdictMet: (ct, maxWip) => ["Target met", `Expected Cycle Time: ${ct}. At this Throughput, WIP can go up to ${maxWip} item${maxWip > 1 ? "s" : ""}.`],
    verdictMissed: (ct, target, excess) => [`Remove ${excess} item${excess > 1 ? "s" : ""} from WIP`, `Target missed. Expected Cycle Time: ${ct}. Target: ${target}.`],
    verdictUnreachable: ["Target out of reach at this Throughput", "Even with a single item in progress."],
    forecast: "Expected", lastItem: "Last item out",
    lag: {
      rising: "The effect is on its way: items that entered earlier leave first.",
      falling: "The drop is on its way: items that entered earlier leave first.",
      settled: "The effect is visible: actual has caught up with expected.",
    },
    replay: "Replay 8 → 24", pause: "Pause", resume: "Resume",
    entry: "In", done: (n) => `${n} item${n === 1 ? "" : "s"} done`,
    legendTarget: "Number: age in days. Cream to red as the target gets closer.",
    legendNoTarget: "Number: age in days. Set a target to turn on the colors.",
    paces: { hour: "1 second = 1 hour", sixHours: "1 second = 6 hours", day: "1 second = 1 day", week: "1 second = 1 week", month: "1 second = 1 month" },
    equivalents: "Equivalents:", and: "and",
    per: { day: "/day", week: "/week", month: "/month" },
    coachingBtn: "Why this matters in coaching",
    coaching: [
      <>If <strong>Throughput</strong> stays the same, increasing <strong>WIP</strong> mechanically increases <strong>Cycle Time</strong>.</>,
      "More items in parallel = each item takes longer. Always.",
      <>The fastest lever to improve predictability: <strong>reduce WIP</strong>.</>,
      "When a manager asks \"why is it taking so long?\", the answer is almost always: too many items in progress at the same time.",
    ],
    credit: ["A", "tool by"],
  },
};

// ─── Opening scenario ────────────────────────────────────
// WIP has just gone from 8 to 24: the forecast has moved, the items have not caught up yet.
const SCENARIO = { from: 8, wip: 24, throughputPerDay: 4 };
const EXAMPLE_TARGET_DAYS = 3;
const startScenario = () => startPipeline({ wip: SCENARIO.from, throughputPerDay: SCENARIO.throughputPerDay });

const LANES = 5;
const TICK_MS = 50;
const MAX_FRAME_MS = 250; // a throttled background tab must not jump ahead

// ─── Helpers ─────────────────────────────────────────────
const localize = (str, lang) => (lang === "fr" ? str.replace(".", ",") : str);

const round = (value) => {
  const n = Number(value.toFixed(6)); // drops float noise from unit conversion
  if (n >= 100) return Math.round(n).toString();
  if (Number.isInteger(n)) return n.toString();
  return n < 0.1 ? n.toFixed(2) : n.toFixed(1);
};

// Rounds two different durations so that they never read as the same number.
const roundApart = (a, b) => {
  let digits = 1;
  while (digits < 6 && a.toFixed(digits) === b.toFixed(digits)) digits++;
  return [a, b].map((n) => String(Number(n.toFixed(digits))));
};

// ─── Segmented control ───────────────────────────────────
function Segmented({ label, options, value, onChange }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((opt) => (
        <button key={opt.value} aria-pressed={value === opt.value} onClick={() => onChange(opt.value)}>
          {opt.label}
        </button>
      ))}
    </div>
  );
}

// ─── Slider ──────────────────────────────────────────────
function Slider({ id, name, unit, value, display, onChange, max }) {
  return (
    <div>
      <div className="setting-head">
        <label htmlFor={id}>{name} <span className="unit">{unit}</span></label>
        <span className="number">{display}</span>
      </div>
      <input id={id} type="range" min={1} max={max} step={1} value={value}
        onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

// ─── Pipeline ────────────────────────────────────────────
const CREAM = [243, 236, 220];
const RED = [200, 16, 46];

// ratio: 0 is cream, 1 is red
function WorkItem({ progress, lane, ratio, label }) {
  const color = CREAM.map((c, i) => Math.round(c + (RED[i] - c) * ratio));
  return (
    <div className="item" style={{
      left: `calc(22px + (100% - 44px) * ${progress})`,
      top: `${((lane + 0.5) / LANES) * 100}%`,
      background: `rgb(${color})`,
      color: ratio > 0.7 ? "#fff" : "#15110d",
    }}>
      {label}
    </div>
  );
}

// ─── Main ────────────────────────────────────────────────
export default function LittlesLawSimulation() {
  const [lang, setLang] = useState("fr");
  const [timeUnit, setTimeUnit] = useState("day");
  const [wip, setWip] = useState(SCENARIO.wip);
  const [throughputPerDay, setThroughputPerDay] = useState(SCENARIO.throughputPerDay);
  const [targetText, setTargetText] = useState(String(EXAMPLE_TARGET_DAYS));
  const [targetIsExample, setTargetIsExample] = useState(true);
  const [pipeline, setPipeline] = useState(startScenario);
  const [running, setRunning] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const t = I18N[lang];
  const parsedTarget = parseFloat(targetText);
  const targetDays = Number.isNaN(parsedTarget) ? null : parsedTarget;
  const flow = readFlow({ wip, throughputPerDay, targetDays, unit: timeUnit });
  const pace = paceFor(throughputPerDay);

  const fmt = (value) => localize(round(value), lang);
  const withUnit = (str, unit) => `${localize(str, lang)} ${t.duration(Number(str), unit)}`;
  const duration = (value, unit = "day") => withUnit(round(value), unit);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // ─── Animation ───────────────────────────────────────
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const interval = setInterval(() => {
      const now = performance.now();
      const days = (Math.min(now - last, MAX_FRAME_MS) / 1000) * pace.daysPerSecond;
      last = now;
      setPipeline((prev) => advance(prev, { wip, throughputPerDay }, days));
    }, TICK_MS);
    return () => clearInterval(interval);
  }, [wip, throughputPerDay, pace.daysPerSecond, running]);

  const replay = () => {
    setWip(SCENARIO.wip);
    setThroughputPerDay(SCENARIO.throughputPerDay);
    setPipeline(startScenario());
    setRunning(true);
  };

  // Without a target there is nothing to judge an age against, so items stay cream.
  const lateness = (age) => {
    if (targetDays === null) return 0;
    return targetDays > 0 ? Math.min(age / targetDays, 1) : 1;
  };
  const ageLabel = (age) => (flow.cycleTimeDays < 2 ? localize(age.toFixed(1), lang) : Math.round(age));

  const readVerdict = () => {
    const { status, maxWip, excess } = flow.verdict;
    if (status === "none") return t.verdictNone;
    if (status === "met") return t.verdictMet(duration(flow.cycleTimeDays), maxWip);
    if (status === "unreachable") return t.verdictUnreachable;
    const [ct, target] = roundApart(flow.cycleTimeDays, targetDays);
    return t.verdictMissed(withUnit(ct, "day"), withUnit(target, "day"), excess);
  };
  const [headline, detail] = readVerdict();
  const lag = lagOf(pipeline, { wip, throughputPerDay });

  return (
    <main className="simulator">
      <header>
        <div>
          <h1>{t.title}</h1>
          <p>{t.formula}</p>
        </div>
        <div className="switches">
          <Segmented label={t.langGroup} value={lang} onChange={setLang}
            options={[{ value: "fr", label: "FR" }, { value: "en", label: "EN" }]} />
          <Segmented label={t.unitGroup} value={timeUnit} onChange={setTimeUnit}
            options={Object.entries(t.units).map(([value, label]) => ({ value, label }))} />
        </div>
      </header>

      <section className={`verdict ${flow.verdict.status}`} aria-live="polite">
        <h2>{headline}</h2>
        <p>{detail}</p>
      </section>

      <section className="panel settings">
        <Slider id="wip" name="WIP" unit={t.wipUnit} max={MAX_WIP}
          value={wip} display={wip} onChange={setWip} />
        <Slider id="throughput" name="Throughput" unit={t.perUnit[timeUnit]}
          max={Math.round(MAX_THROUGHPUT_PER_DAY / perDay(1, timeUnit))}
          value={flow.throughput} display={fmt(flow.throughput)}
          onChange={(v) => setThroughputPerDay(perDay(v, timeUnit))} />
        <div>
          <div className="setting-head">
            <span>{t.forecastLabel} <span className="unit">{t.duration(Number(round(flow.cycleTime)), timeUnit)}</span></span>
            <span className="number">{fmt(flow.cycleTime)}</span>
          </div>
          <div className="target">
            <label htmlFor="target">
              {t.targetLabel}
              {targetIsExample && <span className="hint">{t.targetExample}</span>}
            </label>
            <input id="target" type="number" min="0" step="any" inputMode="decimal" placeholder="?"
              value={targetText}
              onChange={(e) => { setTargetText(e.target.value); setTargetIsExample(false); }} />
          </div>
        </div>
      </section>

      <section className="panel flow">
        <div className="lag">
          <p>{t.forecast} <b>{duration(flow.cycleTimeDays)}</b></p>
          <p>{t.lastItem} <b>{duration(pipeline.lastCycleTime ?? SCENARIO.from / SCENARIO.throughputPerDay)}</b></p>
          <p className="message">{t.lag[lag]}</p>
          <div className="actions">
            <button onClick={replay}>{t.replay}</button>
            <button onClick={() => setRunning(!running)}>{running ? t.pause : t.resume}</button>
          </div>
        </div>
        <div className="track" aria-hidden="true">
          {pipeline.items.map((item) => (
            <WorkItem key={item.id} progress={item.progress} lane={item.id % LANES}
              ratio={lateness(item.age)} label={ageLabel(item.age)} />
          ))}
        </div>
        <div className="ends">
          <span>{t.entry}</span>
          <span>{t.done(pipeline.completed)}</span>
        </div>
        <p className="caption">{targetDays === null ? t.legendNoTarget : t.legendTarget} {t.paces[pace.per]}.</p>
        <p className="caption">
          {t.equivalents}{" "}
          {flow.equivalents
            .map((eq) => `${fmt(eq.throughput)}${t.per[eq.unit]} ${t.and} ${duration(eq.cycleTime, eq.unit)}`)
            .join(lang === "fr" ? " ; " : "; ")}.
        </p>
      </section>

      <details className="panel">
        <summary>{t.coachingBtn}</summary>
        {t.coaching.map((line, i) => <p key={i}>{line}</p>)}
      </details>

      <footer>
        {t.credit[0]} <a href="https://collaborationsolved.com" target="_blank" rel="noopener noreferrer">Collaboration Solved</a>
        {" "}{t.credit[1]} Pierre-Cyril Denant — 2026
      </footer>
    </main>
  );
}
