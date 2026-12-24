import { useState, useEffect } from "react";
import { perDay, readFlow } from "./flow";
import { advance, paceFor, startPipeline } from "./pipeline";

// ─── Brand palette ───────────────────────────────────────
const B = {
  vert: "#006946",
  vertLight: "#00875a",
  vertPale: "#e6f2ed",
  vertGlow: "rgba(0,105,70,0.12)",
  jaune: "#FFF200",
  jauneMuted: "#e6d900",
  jaunePale: "#fffde6",
  jauneGlow: "rgba(255,242,0,0.18)",
  creme: "#FBF3EB",
  cremeDeep: "#f3e8da",
  white: "#ffffff",
  text: "#1a2e23",
  textSoft: "#3d5a4a",
  textMuted: "#7a8f82",
  border: "#e4d9cd",
  borderLight: "#f0e6da",
  shadow: "0 1px 3px rgba(0,40,20,0.06), 0 6px 16px rgba(0,40,20,0.04)",
  shadowHover: "0 2px 8px rgba(0,40,20,0.08), 0 12px 28px rgba(0,40,20,0.06)",
  cyclePurple: "#6c5ce7",
  cyclePurplePale: "#f0eeff",
  cyclePurpleGlow: "rgba(108,92,231,0.12)",
  danger: "#d63031",
  dangerPale: "#fef0f0",
};

// ─── i18n ────────────────────────────────────────────────
const I18N = {
  fr: {
    title: "Loi de Little",
    titleSub: "Simulateur interactif",
    subtitle: "WIP = Throughput × Cycle Time",
    wipLabel: "WIP", wipSub: "En cours",
    tpLabel: "Throughput", tpSub: "Débit de sortie",
    ctLabel: "Cycle Time", ctSub: "Temps de traversée",
    items: "items",
    entry: "ENTRÉE ▸", done: "▸ TERMINÉ",
    legendTarget: "Chiffre = âge en jours. Couleur : vert → rouge à l'approche de la cible.",
    legendNoTarget: "Chiffre = âge en jours. Saisir une cible pour activer les couleurs.",
    lastItem: (ct, unit) => `Dernier item : ${ct} ${unit}`,
    paces: { hour: "1 s = 1 heure", sixHours: "1 s = 6 heures", day: "1 s = 1 jour", week: "1 s = 1 semaine", month: "1 s = 1 mois" },
    controls: "Paramètres", pause: "Pause", resume: "Reprendre",
    wipSlider: "WIP (items en cours)",
    tpSlider: (u) => `Throughput (items/${u})`,
    coachingBtn: "Pourquoi c'est utile en coaching",
    coachingTitle: "En coaching, ça veut dire :",
    coachingP1: (tpC, wipC, ctC) =>
      <>Si le <span style={{ color: tpC, fontWeight: 700 }}>Throughput</span> ne change pas, augmenter le <span style={{ color: wipC, fontWeight: 700 }}>WIP</span> augmente mécaniquement le <span style={{ color: ctC, fontWeight: 700 }}>Cycle Time</span>.</>,
    coachingP2: "Plus d'items en parallèle = chaque item prend plus longtemps. Toujours.",
    coachingP3: (wipC) =>
      <>Le levier le plus rapide pour améliorer la prévisibilité : <strong style={{ color: wipC }}>réduire le WIP</strong>.</>,
    coachingTip: "Quand un manager demande \"pourquoi c'est si long ?\", la réponse est presque toujours : trop d'items en cours en même temps.",
    targetLabel: (u) => `Cycle Time cible (${u})`,
    verdictNone: "Quel Cycle Time est acceptable ? Saisir une cible pour obtenir un diagnostic.",
    verdictMet: (maxWip) => `Cible tenue. À ce débit, le WIP peut monter jusqu'à ${maxWip} item${maxWip > 1 ? "s" : ""}.`,
    verdictMissed: (ct, target, unit, excess) => `Cible dépassée : ${ct} ${unit} au lieu de ${target}. À ce débit, retirer ${excess} item${excess > 1 ? "s" : ""} du WIP.`,
    verdictUnreachable: "Cible hors d'atteinte à ce débit, même avec 1 seul item en cours.",
    isPlural: (n) => n >= 2,
    unitLabel: "Unité", langLabel: "Langue",
    also: "soit",
    perDay: "/jour", perWeek: "/sem.", perMonth: "/mois",
    days: "jours", weeks: "sem.", months: "mois",
    tuDay: "Jours", tuWeek: "Semaines", tuMonth: "Mois",
    unitDay: "jour", unitDays: "jours",
    unitWeek: "sem.", unitWeeks: "sem.",
    unitMonth: "mois", unitMonths: "mois",
  },
  en: {
    title: "Little's Law",
    titleSub: "Interactive Simulator",
    subtitle: "WIP = Throughput × Cycle Time",
    wipLabel: "WIP", wipSub: "In progress",
    tpLabel: "Throughput", tpSub: "Output rate",
    ctLabel: "Cycle Time", ctSub: "Time in system",
    items: "items",
    entry: "IN ▸", done: "▸ DONE",
    legendTarget: "Number = age in days. Color: green → red as the target gets closer.",
    legendNoTarget: "Number = age in days. Set a target to turn on the colors.",
    lastItem: (ct, unit) => `Last item: ${ct} ${unit}`,
    paces: { hour: "1 s = 1 hour", sixHours: "1 s = 6 hours", day: "1 s = 1 day", week: "1 s = 1 week", month: "1 s = 1 month" },
    controls: "Settings", pause: "Pause", resume: "Resume",
    wipSlider: "WIP (items in progress)",
    tpSlider: (u) => `Throughput (items/${u})`,
    coachingBtn: "Why this matters in coaching",
    coachingTitle: "In coaching, this means:",
    coachingP1: (tpC, wipC, ctC) =>
      <>If <span style={{ color: tpC, fontWeight: 700 }}>Throughput</span> stays the same, increasing <span style={{ color: wipC, fontWeight: 700 }}>WIP</span> mechanically increases <span style={{ color: ctC, fontWeight: 700 }}>Cycle Time</span>.</>,
    coachingP2: "More items in parallel = each item takes longer. Always.",
    coachingP3: (wipC) =>
      <>The fastest lever to improve predictability: <strong style={{ color: wipC }}>reduce WIP</strong>.</>,
    coachingTip: "When a manager asks \"why is it taking so long?\", the answer is almost always: too many items in progress at the same time.",
    targetLabel: (u) => `Target Cycle Time (${u})`,
    verdictNone: "What Cycle Time is acceptable? Set a target to get a diagnosis.",
    verdictMet: (maxWip) => `Target met. At this Throughput, WIP can go up to ${maxWip} item${maxWip > 1 ? "s" : ""}.`,
    verdictMissed: (ct, target, unit, excess) => `Target missed: ${ct} ${unit} instead of ${target}. At this Throughput, remove ${excess} item${excess > 1 ? "s" : ""} from WIP.`,
    verdictUnreachable: "Target out of reach at this Throughput, even with a single item in progress.",
    isPlural: (n) => n !== 1,
    unitLabel: "Unit", langLabel: "Lang",
    also: "i.e.",
    perDay: "/day", perWeek: "/wk", perMonth: "/mo",
    days: "days", weeks: "wks", months: "mos",
    tuDay: "Days", tuWeek: "Weeks", tuMonth: "Months",
    unitDay: "day", unitDays: "days",
    unitWeek: "wk", unitWeeks: "wks",
    unitMonth: "mo", unitMonths: "mos",
  },
};

// ─── Shared styles ───────────────────────────────────────
const card = {
  background: B.white,
  borderRadius: 16,
  border: `1px solid ${B.border}`,
  boxShadow: B.shadow,
  overflow: "hidden",
};

const mono = "'JetBrains Mono', 'Fira Code', monospace";
const sans = "'DM Sans', 'Inter', system-ui, sans-serif";

// ─── Toggle Pill ─────────────────────────────────────────
function TogglePill({ options, value, onChange }) {
  return (
    <div style={{
      display: "inline-flex", borderRadius: 10, padding: 3,
      background: B.cremeDeep, gap: 2,
    }}>
      {options.map((opt) => (
        <button key={opt.value} onClick={() => onChange(opt.value)} style={{
          padding: "4px 14px", fontSize: 11, fontWeight: 700,
          fontFamily: mono, border: "none", borderRadius: 8, cursor: "pointer",
          background: value === opt.value ? B.white : "transparent",
          color: value === opt.value ? B.vert : B.textMuted,
          boxShadow: value === opt.value ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
          transition: "all 0.2s ease",
        }}>
          {opt.label}
        </button>
      ))}
    </div>
  );
}

// ─── Pipeline ────────────────────────────────────────────
const LANES = 5;
const EDGE = 24;
const TICK_MS = 50;
const MAX_FRAME_MS = 250; // a throttled background tab must not jump ahead

const along = (ratio) => `calc(${EDGE}px + (100% - ${2 * EDGE}px) * ${ratio})`;

// ratio: 0 is green, 1 is red
function WorkItem({ left, top, ratio, label, size = 26 }) {
  const r = Math.round(0 + ratio * 214);
  const g = Math.round(105 - ratio * 57);
  const b = Math.round(70 - ratio * 21);
  const col = `rgb(${r},${g},${b})`;

  return (
    <div style={{
      position: "absolute", left, top, transform: "translate(-50%, -50%)",
      width: size, height: size, borderRadius: 8,
      background: col, opacity: 0.9,
      transition: `left ${TICK_MS}ms linear, background 0.5s ease`,
      boxShadow: `0 2px 8px ${col}33`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: 8, fontWeight: 800,
      color: "#fff",
      fontFamily: mono,
    }}>
      {label}
    </div>
  );
}

// ─── Slider ──────────────────────────────────────────────
function Slider({ label, value, display = value, onChange, min, max, step, color }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{
        display: "flex", justifyContent: "space-between",
        marginBottom: 8, alignItems: "baseline",
      }}>
        <span style={{
          fontSize: 11, fontWeight: 600, color: B.textMuted,
          letterSpacing: 0.6, textTransform: "uppercase", fontFamily: sans,
        }}>{label}</span>
        <span style={{
          fontSize: 20, fontWeight: 800, color,
          fontFamily: mono, lineHeight: 1,
        }}>{display}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: "100%", accentColor: color, height: 6, cursor: "pointer" }}
      />
      <div style={{
        display: "flex", justifyContent: "space-between",
        fontSize: 10, color: B.textMuted, marginTop: 3, fontFamily: mono,
      }}>
        <span>{min}</span><span>{max}</span>
      </div>
    </div>
  );
}

// ─── Target field ────────────────────────────────────────
function TargetField({ label, value, onChange }) {
  return (
    <label style={{
      display: "flex", justifyContent: "space-between",
      alignItems: "center", gap: 12,
    }}>
      <span style={{
        fontSize: 11, fontWeight: 600, color: B.textMuted,
        letterSpacing: 0.6, textTransform: "uppercase", fontFamily: sans,
      }}>{label}</span>
      <input type="number" min="0" step="any" inputMode="decimal" placeholder="?"
        value={value} onChange={(e) => onChange(e.target.value)}
        style={{
          width: 96, padding: "6px 10px", fontSize: 16, fontWeight: 800,
          fontFamily: mono, textAlign: "right", color: B.cyclePurple,
          background: B.white, border: `1.5px solid ${B.border}`, borderRadius: 8,
        }}
      />
    </label>
  );
}

// ─── Helpers ─────────────────────────────────────────────
const fmt = (value) => {
  const n = Number(value.toFixed(6)); // drops float noise from unit conversion
  if (n >= 100) return Math.round(n).toString();
  if (Number.isInteger(n)) return n.toString();
  return n < 0.1 ? n.toFixed(2) : n.toFixed(1);
};

// Formats two different durations so that they never read as the same number.
const fmtApart = (a, b) => {
  let digits = 1;
  while (digits < 6 && a.toFixed(digits) === b.toFixed(digits)) digits++;
  return [a, b].map((n) => String(Number(n.toFixed(digits))));
};

// ─── Main ────────────────────────────────────────────────
export default function LittlesLawSimulation() {
  const [lang, setLang] = useState("fr");
  const [timeUnit, setTimeUnit] = useState("day");
  const [wip, setWip] = useState(8);
  const [throughputPerDay, setThroughputPerDay] = useState(4);
  const [targetDays, setTargetDays] = useState(null);
  const [targetText, setTargetText] = useState("");
  const [pipeline, setPipeline] = useState(() => startPipeline({ wip, throughputPerDay }));
  const [running, setRunning] = useState(true);
  const [showFormula, setShowFormula] = useState(false);

  const t = I18N[lang];
  const flow = readFlow({ wip, throughputPerDay, targetDays, unit: timeUnit });
  const pace = paceFor(throughputPerDay);
  const tpStr = fmt(flow.throughput);
  const ctStr = fmt(flow.cycleTime);

  const unitLabels = {
    day:   { per: t.perDay,   ct: t.days },
    week:  { per: t.perWeek,  ct: t.weeks },
    month: { per: t.perMonth, ct: t.months },
  };
  const curUnit = unitLabels[timeUnit];
  const tuKey = timeUnit.charAt(0).toUpperCase() + timeUnit.slice(1);
  const unitSingular = t[`unit${tuKey}`];

  const sliderConfig = {
    day: { min: 1, max: 30, step: 1 },
    week: { min: 1, max: 60, step: 1 },
    month: { min: 1, max: 120, step: 1 },
  };
  const sc = sliderConfig[timeUnit];

  const handleTargetChange = (text) => {
    const value = parseFloat(text);
    setTargetText(text);
    setTargetDays(Number.isNaN(value) ? null : value);
  };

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

  const hasTarget = targetDays !== null;
  // Without a target there is nothing to judge an age against, so items stay green.
  const lateness = (age) => {
    if (!hasTarget) return 0;
    return targetDays > 0 ? Math.min(age / targetDays, 1) : 1;
  };
  const ageLabel = (age) => (flow.cycleTimeDays < 2 ? age.toFixed(1) : Math.round(age));
  const daysWord = (str) => (t.isPlural(Number(str)) ? t.days : t.unitDay);
  const lastStr = pipeline.lastCycleTime === null ? null : fmt(pipeline.lastCycleTime);

  // ─── Insight ─────────────────────────────────────────
  const getInsight = () => {
    const { status, maxWip, excess } = flow.verdict;
    if (status === "none") return { text: t.verdictNone, icon: "→", color: B.textSoft, bg: B.creme };
    if (status === "met") return { text: t.verdictMet(maxWip), icon: "✦", color: B.vert, bg: B.vertPale };
    if (status === "unreachable") return { text: t.verdictUnreachable, icon: "⚠️", color: B.danger, bg: B.dangerPale };
    const [ct, target] = fmtApart(flow.cycleTimeDays, targetDays);
    return { text: t.verdictMissed(ct, target, daysWord(ct), excess), icon: "⚠️", color: B.danger, bg: B.dangerPale };
  };
  const insight = getInsight();

  const langOptions = [{ value: "fr", label: "FR" }, { value: "en", label: "EN" }];
  const unitOptions = [
    { value: "day", label: t.tuDay },
    { value: "week", label: t.tuWeek },
    { value: "month", label: t.tuMonth },
  ];

  return (
    <div style={{
      minHeight: "100vh", background: B.creme, color: B.text,
      fontFamily: sans, padding: "24px 16px",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;600;700;800&display=swap" rel="stylesheet" />

      <div style={{ maxWidth: 820, margin: "0 auto" }}>

        {/* ═══ Header ═══ */}
        <div style={{ marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{
              fontSize: 26, fontWeight: 800, fontFamily: sans,
              margin: 0, color: B.vert, letterSpacing: -0.5, lineHeight: 1.1,
            }}>
              {t.title}
              <span style={{
                display: "inline-block", fontSize: 10, fontWeight: 700,
                background: B.jaune, color: B.text, padding: "2px 8px",
                borderRadius: 6, marginLeft: 10, verticalAlign: "middle",
                fontFamily: mono, letterSpacing: 0.5,
              }}>SIM</span>
            </h1>
            <p style={{ color: B.textMuted, fontSize: 13, margin: "4px 0 0", fontFamily: mono }}>{t.subtitle}</p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <TogglePill options={langOptions} value={lang} onChange={setLang} />
            <TogglePill options={unitOptions} value={timeUnit} onChange={setTimeUnit} />
          </div>
        </div>

        {/* ═══ Bento Grid ═══ */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1.2fr",
          gridTemplateRows: "auto auto auto auto",
          gap: 12,
        }}>

          {/* ── Metric: WIP ── */}
          <div style={{ ...card, padding: "20px 18px", position: "relative", overflow: "hidden" }}>
            <div style={{
              position: "absolute", top: -20, right: -20, width: 80, height: 80,
              borderRadius: "50%", background: B.jauneGlow,
            }} />
            <div style={{ position: "relative" }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: B.textMuted, letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 6 }}>
                {t.wipLabel}
              </div>
              <div style={{ fontSize: 38, fontWeight: 800, color: "#b8860b", fontFamily: mono, lineHeight: 1 }}>
                {wip}
              </div>
              <div style={{ fontSize: 11, color: B.textMuted, marginTop: 4 }}>{t.items} · {t.wipSub}</div>
            </div>
          </div>

          {/* ── Metric: Throughput ── */}
          <div style={{ ...card, padding: "20px 18px", position: "relative", overflow: "hidden" }}>
            <div style={{
              position: "absolute", top: -20, right: -20, width: 80, height: 80,
              borderRadius: "50%", background: B.vertGlow,
            }} />
            <div style={{ position: "relative" }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: B.textMuted, letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 6 }}>
                {t.tpLabel}
              </div>
              <div style={{ fontSize: 38, fontWeight: 800, color: B.vert, fontFamily: mono, lineHeight: 1 }}>
                {tpStr}
              </div>
              <div style={{ fontSize: 11, color: B.textMuted, marginTop: 4 }}>{t.items}{curUnit.per} · {t.tpSub}</div>
            </div>
          </div>

          {/* ── Metric: Cycle Time (larger) ── */}
          <div style={{
            ...card, padding: "20px 18px", position: "relative", overflow: "hidden",
            background: `linear-gradient(135deg, ${B.white} 60%, ${B.cyclePurplePale})`,
          }}>
            <div style={{
              position: "absolute", top: -20, right: -20, width: 80, height: 80,
              borderRadius: "50%", background: B.cyclePurpleGlow,
            }} />
            <div style={{ position: "relative" }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: B.textMuted, letterSpacing: 1.2, textTransform: "uppercase", marginBottom: 6 }}>
                {t.ctLabel}
              </div>
              <div style={{ fontSize: 38, fontWeight: 800, color: B.cyclePurple, fontFamily: mono, lineHeight: 1 }}>
                {ctStr}
              </div>
              <div style={{ fontSize: 11, color: B.textMuted, marginTop: 4 }}>{curUnit.ct} · {t.ctSub}</div>
            </div>
          </div>

          {/* ── Equivalences (full width) ── */}
          <div style={{
            gridColumn: "1 / -1",
            ...card, padding: "10px 18px",
            display: "flex", alignItems: "center", justifyContent: "center",
            gap: 6, flexWrap: "wrap",
            fontFamily: mono, fontSize: 12, color: B.textMuted,
            background: B.white,
          }}>
            <span style={{ opacity: 0.6, fontSize: 11 }}>{t.also}</span>
            {flow.equivalents.map((eq, i) => (
              <span key={eq.unit}>
                {i > 0 && <span style={{ margin: "0 4px", opacity: 0.3 }}>·</span>}
                <span style={{ color: B.vert, fontWeight: 700 }}>{fmt(eq.throughput)}</span>
                <span>{unitLabels[eq.unit].per}</span>
                <span style={{ margin: "0 3px", opacity: 0.3 }}>=</span>
                <span style={{ color: B.cyclePurple, fontWeight: 700 }}>{fmt(eq.cycleTime)}</span>
                <span> {unitLabels[eq.unit].ct}</span>
              </span>
            ))}
            <span style={{ margin: "0 4px", opacity: 0.3 }}>│</span>
            <span style={{ fontSize: 11 }}>
              <span style={{ color: "#b8860b", fontWeight: 700 }}>{wip}</span>
              {" = "}
              <span style={{ color: B.vert, fontWeight: 700 }}>{tpStr}</span>
              {" × "}
              <span style={{ color: B.cyclePurple, fontWeight: 700 }}>{ctStr}</span>
              {" ✓"}
            </span>
          </div>

          {/* ── Pipeline (full width) ── */}
          <div style={{ gridColumn: "1 / -1", ...card }}>
            <div style={{
              display: "flex", justifyContent: "space-between",
              padding: "10px 16px 0", fontSize: 10, color: B.textMuted,
              fontWeight: 700, letterSpacing: 1, fontFamily: mono, gap: 8,
            }}>
              <span>{t.entry}</span>
              {lastStr !== null && (
                <span style={{ color: B.cyclePurple, letterSpacing: 0 }}>{t.lastItem(lastStr, daysWord(lastStr))}</span>
              )}
              <span style={{ color: B.vert }}>{t.done} ({pipeline.completed})</span>
            </div>
            <div
              style={{
                position: "relative", height: 170, margin: "6px 10px 4px",
                borderRadius: 12,
                background: `linear-gradient(90deg, ${B.creme} 0%, ${B.cremeDeep}44 100%)`,
                border: `1px solid ${B.borderLight}`,
                overflow: "hidden",
              }}
            >
              {/* Grid lines */}
              {[0.25, 0.5, 0.75].map((pct) => (
                <div key={pct} style={{
                  position: "absolute", left: `${pct * 100}%`, top: 0, bottom: 0,
                  width: 1, background: B.borderLight,
                }} />
              ))}
              <div style={{
                position: "absolute", top: "50%", left: "50%",
                transform: "translate(-50%, -50%)", fontSize: 36,
                color: B.border, fontFamily: mono,
                pointerEvents: "none", userSelect: "none", opacity: 0.4,
              }}>
                → → →
              </div>
              {pipeline.items.map((item) => (
                <WorkItem
                  key={item.id}
                  left={along(item.progress)}
                  top={along((item.id % LANES + 0.5) / LANES)}
                  ratio={lateness(item.age)}
                  label={ageLabel(item.age)}
                />
              ))}
            </div>
            <div style={{
              padding: "4px 16px 10px", fontSize: 10,
              color: B.textMuted, textAlign: "center", fontFamily: sans,
            }}>
              {hasTarget ? t.legendTarget : t.legendNoTarget}
              {" · "}<span style={{ fontFamily: mono, fontWeight: 700, whiteSpace: "nowrap" }}>{t.paces[pace.per]}</span>
            </div>
          </div>

          {/* ── Controls (2 cols) ── */}
          <div style={{ gridColumn: "1 / 3", ...card, padding: "18px 20px" }}>
            <div style={{
              display: "flex", justifyContent: "space-between",
              alignItems: "center", marginBottom: 16,
            }}>
              <span style={{
                fontSize: 11, fontWeight: 700, letterSpacing: 1,
                textTransform: "uppercase", color: B.textMuted,
              }}>{t.controls}</span>
              <button onClick={() => setRunning(!running)} style={{
                background: running ? B.dangerPale : B.vertPale,
                color: running ? B.danger : B.vert,
                border: `1.5px solid ${running ? B.danger : B.vert}33`,
                borderRadius: 10, padding: "6px 16px", fontSize: 12,
                fontWeight: 700, cursor: "pointer", fontFamily: mono,
                transition: "all 0.2s",
              }}>
                {running ? `■ ${t.pause}` : `▶ ${t.resume}`}
              </button>
            </div>
            <Slider label={t.wipSlider} value={wip} onChange={setWip} min={1} max={30} step={1} color="#b8860b" />
            <Slider label={t.tpSlider(unitSingular)} value={flow.throughput} display={tpStr} onChange={(v) => setThroughputPerDay(perDay(v, timeUnit))} min={sc.min} max={sc.max} step={sc.step} color={B.vert} />
            <TargetField label={t.targetLabel(t.days)} value={targetText} onChange={handleTargetChange} />
          </div>

          {/* ── Insight (1 col) ── */}
          <div style={{
            ...card, padding: "18px 16px",
            background: insight.bg, borderColor: `${insight.color}22`,
            display: "flex", flexDirection: "column", justifyContent: "center",
          }}>
            <div style={{
              fontSize: 22, marginBottom: 8, lineHeight: 1,
            }}>{insight.icon}</div>
            <div style={{
              fontSize: 13, lineHeight: 1.6, color: insight.color, fontWeight: 500,
            }}>
              {insight.text}
            </div>
          </div>

          {/* ── Coaching (full width) ── */}
          <div style={{ gridColumn: "1 / -1" }}>
            <button onClick={() => setShowFormula(!showFormula)} style={{
              width: "100%", ...card,
              padding: "14px 20px", cursor: "pointer",
              display: "flex", alignItems: "center", gap: 10,
              fontSize: 13, fontWeight: 600, color: B.textSoft,
              textAlign: "left", fontFamily: sans,
              border: `1px solid ${B.border}`,
              transition: "box-shadow 0.2s",
            }}>
              <span style={{
                display: "inline-flex", alignItems: "center", justifyContent: "center",
                width: 24, height: 24, borderRadius: 8,
                background: B.vertPale, color: B.vert, fontSize: 12,
                fontFamily: mono, fontWeight: 800, flexShrink: 0,
              }}>
                {showFormula ? "−" : "+"}
              </span>
              {t.coachingBtn}
            </button>

            {showFormula && (
              <div style={{
                ...card, marginTop: -1,
                borderTopLeftRadius: 0, borderTopRightRadius: 0,
                padding: 24, fontSize: 14, lineHeight: 1.8, color: B.textSoft,
              }}>
                <div style={{
                  marginBottom: 20, padding: 16, background: B.creme,
                  borderRadius: 12, fontFamily: mono, textAlign: "center",
                  fontSize: 18, color: B.text, fontWeight: 600,
                }}>
                  <span style={{ color: "#b8860b" }}>WIP</span>{" = "}
                  <span style={{ color: B.vert }}>Throughput</span>{" × "}
                  <span style={{ color: B.cyclePurple }}>Cycle Time</span>
                </div>
                <p style={{ margin: "0 0 12px", fontWeight: 700, color: B.text }}>{t.coachingTitle}</p>
                <p style={{ margin: "0 0 10px" }}>→ {t.coachingP1(B.vert, "#b8860b", B.cyclePurple)}</p>
                <p style={{ margin: "0 0 10px" }}>→ {t.coachingP2}</p>
                <p style={{ margin: "0 0 10px" }}>→ {t.coachingP3("#b8860b")}</p>
                <div style={{
                  marginTop: 16, paddingTop: 14,
                  borderTop: `1px solid ${B.border}`,
                  fontSize: 13, color: B.textMuted, fontStyle: "italic",
                }}>
                  💡 {t.coachingTip}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ═══ Footer ═══ */}
        <div style={{
          marginTop: 28, paddingTop: 16,
          borderTop: `1px solid ${B.border}`,
          textAlign: "center", fontSize: 11,
          color: B.textMuted, fontFamily: mono,
          letterSpacing: 0.3, lineHeight: 1.6,
        }}>
          {lang === "fr" ? "Un outil" : "A tool by"}{" "}
          <a href="https://collaborationsolved.com" target="_blank" rel="noopener noreferrer"
            style={{ color: B.vert, textDecoration: "none", fontWeight: 700 }}>
            Collaboration Solved
          </a>
          {" "}{lang === "fr" ? "par" : "by"} Pierre-Cyril Denant — 2026
        </div>
      </div>
    </div>
  );
}