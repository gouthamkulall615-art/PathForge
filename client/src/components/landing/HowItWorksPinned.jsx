// client/src/components/landing/HowItWorksPinned.jsx
// Same file name, so your imports keep working. No GSAP, no pinning.
//
// Layout: centered headline, a three-step rail, and one wide glass stage underneath.
// The stage's glow shifts from sky blue to forge orange as the steps advance,
// which is the one memorable move in this section. Everything else stays quiet.
//
// Behavior: steps auto-advance (about 7s each) only while on screen. Hover, focus,
// or the Pause button stops it. Clicking a step jumps to it.
// With reduced motion there is no autoplay and every demo shows its final state.

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Pause, Play } from "lucide-react";

const _m = motion;

const DISPLAY = "var(--font-display, 'Bricolage Grotesque'), ui-sans-serif, system-ui, sans-serif";
const STEP_MS = 7000;

const STEPS = [
  {
    title: "Answer a short skill check",
    body: "Six questions on your tracks, experience, weekly hours and target date.",
    glow: "0 40px 120px -30px rgba(29,111,224,0.55)",
  },
  {
    title: "Skip what you already know",
    body: "Passed phases are mastered. Partly familiar ones become a quick review.",
    glow: "0 40px 120px -30px rgba(70,120,230,0.5), 0 0 0 1px rgba(255,170,100,0.25)",
  },
  {
    title: "Forge the map",
    body: "Mark topics done and watch the map heat up, with a finish date that updates.",
    glow: "0 40px 120px -30px rgba(255,138,61,0.6), 0 0 0 1px rgba(255,138,61,0.4)",
  },
];

/* Counts 0 -> count, one step every `gap` ms, once `run` is true. */
function useStages(count, gap, run, reduce) {
  const [stage, setStage] = useState(reduce ? count : 0);
  useEffect(() => {
    if (reduce || !run) return;
    const timers = [];
    for (let i = 1; i <= count; i++) timers.push(setTimeout(() => setStage(i), 500 + i * gap));
    return () => timers.forEach(clearTimeout);
  }, [run, reduce, count, gap]);
  return reduce ? count : stage;
}

const rowBase =
  "flex items-center justify-between gap-4 rounded-2xl border px-5 py-4 transition-colors duration-500";

/* ---------- Step 1: the quiz answers itself ---------- */

function QuizDemo({ run, reduce }) {
  const stage = useStages(2, 1100, run, reduce);
  const options = ["Not modified", "Unauthorized", "Server error", "Moved permanently"];
  return (
    <div>
      <div className="flex items-center justify-between text-base text-[#4a6490] dark:text-slate-300">
        <span>Question 3 of 5</span>
        <span className="tabular-nums">Backend track</span>
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
              i < 2 || (i === 2 && stage >= 2) ? "bg-[#1d6fe0]" : "bg-[#d8e6fa] dark:bg-white/15"
            }`}
          />
        ))}
      </div>
      <p
        className="mt-6 text-2xl font-semibold leading-snug text-[#0a2a72] dark:text-white sm:text-3xl"
        style={{ fontFamily: DISPLAY, letterSpacing: "-0.02em" }}
      >
        What does an HTTP 304 response mean?
      </p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {options.map((o, i) => {
          const picked = i === 0 && stage >= 1;
          return (
            <li
              key={o}
              className={`${rowBase} text-lg ${
                picked
                  ? "border-[#1d6fe0] bg-[#e3efff] font-medium text-[#0a2a72] dark:bg-[#1d6fe0]/25 dark:text-white"
                  : "border-[#d8e6fa] bg-white text-[#4a6490] dark:border-white/10 dark:bg-white/5 dark:text-slate-300"
              }`}
            >
              {o}
              {picked && <Check className="h-5 w-5 shrink-0 text-[#1d6fe0]" aria-hidden="true" />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- Step 2: phases get sorted ---------- */

const PHASES = [
  { name: "Internet fundamentals", state: "Mastered" },
  { name: "JavaScript core", state: "Review" },
  { name: "Node and Express", state: "Scheduled" },
  { name: "Databases", state: "Scheduled" },
];
const PHASE_STYLE = {
  Checking: "bg-[#eef2f8] text-[#8aa0c4] dark:bg-white/10 dark:text-slate-400",
  Mastered: "bg-[#1d6fe0] text-white",
  Review: "bg-[#fff1dd] text-[#b45309]",
  Scheduled: "bg-[#eef2f8] text-[#4a6490] dark:bg-white/10 dark:text-slate-300",
};

function PhasesDemo({ run, reduce }) {
  const stage = useStages(PHASES.length, 700, run, reduce);
  const done = stage >= PHASES.length;
  return (
    <div>
      <div className="flex items-center justify-between text-base text-[#4a6490] dark:text-slate-300">
        <span>Your calibrated path</span>
        <span
          className={`font-semibold tabular-nums transition-opacity duration-500 ${
            done ? "opacity-100 text-[#1d6fe0]" : "opacity-0"
          }`}
        >
          28 hours skipped
        </span>
      </div>
      <ul className="mt-5 space-y-3">
        {PHASES.map((p, i) => {
          const ready = stage > i;
          const label = ready ? p.state : "Checking";
          return (
            <li
              key={p.name}
              className={`${rowBase} ${
                ready && p.state === "Mastered"
                  ? "border-[#1d6fe0]/40 bg-[#eef5ff] dark:bg-[#1d6fe0]/20"
                  : "border-[#d8e6fa] bg-white dark:border-white/10 dark:bg-white/5"
              }`}
            >
              <span className="text-lg font-medium text-[#0a2a72] dark:text-white">{p.name}</span>
              <span
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold transition-colors duration-500 ${PHASE_STYLE[label]}`}
              >
                {ready && p.state === "Mastered" && <Check className="h-4 w-4" aria-hidden="true" />}
                {label}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-base text-[#4a6490] dark:text-slate-300">
        1 phase mastered, 1 fast review, 2 scheduled on your calendar.
      </p>
    </div>
  );
}

/* ---------- Step 3: the map heats up ---------- */

const TOPICS = [
  { name: "Routing", heat: ["Cold", "Heating", "Forged", "Forged", "Forged"] },
  { name: "Middleware", heat: ["Cold", "Cold", "Heating", "Forged", "Forged"] },
  { name: "Authentication", heat: ["Cold", "Cold", "Cold", "Heating", "Heating"] },
  { name: "Database queries", heat: ["Cold", "Cold", "Cold", "Cold", "Heating"] },
];
const HEAT_STYLE = {
  Forged: "bg-[#ff8a3d] text-white",
  Heating: "bg-[#ffd9b8] text-[#9a3f00]",
  Cold: "bg-[#e3efff] text-[#1146b8] dark:bg-white/10 dark:text-slate-200",
};
const FORGED_PERCENT = [0, 10, 22, 38, 46];
const WEEKS_LEFT = [24, 23, 21, 18, 16];

function MapDemo({ run, reduce }) {
  const stage = useStages(4, 1000, run, reduce);
  return (
    <div className="grid gap-6 md:grid-cols-[1.1fr_1fr] md:items-stretch">
      <ul className="space-y-3">
        {TOPICS.map((t) => {
          const heat = t.heat[stage];
          return (
            <li
              key={t.name}
              className={`${rowBase} border-[#d8e6fa] bg-white dark:border-white/10 dark:bg-white/5`}
            >
              <span className="text-lg font-medium text-[#0a2a72] dark:text-white">{t.name}</span>
              <span
                className={`rounded-full px-3 py-1 text-sm font-semibold transition-colors duration-700 ${HEAT_STYLE[heat]}`}
              >
                {heat}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-col justify-between rounded-2xl bg-[#0a2a72] p-6 text-white">
        <p className="text-base text-white/75">Projected finish</p>
        <p
          className="mt-1 text-4xl font-bold tabular-nums"
          style={{ fontFamily: DISPLAY, letterSpacing: "-0.02em" }}
        >
          14 Mar 2027
        </p>
        <div>
          <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/20" aria-hidden="true">
            <div
              className="h-full rounded-full bg-[#ff8a3d] transition-[width] duration-700"
              style={{ width: `${FORGED_PERCENT[stage]}%` }}
            />
          </div>
          <p className="mt-2 text-sm tabular-nums text-white/80">
            {FORGED_PERCENT[stage]}% forged, {WEEKS_LEFT[stage]} weeks left
          </p>
        </div>
      </div>
    </div>
  );
}

const DEMOS = [QuizDemo, PhasesDemo, MapDemo];

/* ---------- Section ---------- */

export default function HowItWorksPinned() {
  const reduce = useReducedMotion();
  const rootRef = useRef(null);
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const playing = inView && !hovered && !userPaused && !reduce;
  const Demo = DEMOS[active];

  return (
    <section
      id="how-it-works"
      ref={rootRef}
      className="relative isolate overflow-hidden px-4 py-24 sm:py-32"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      <style>{`
        @keyframes pf-step-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        .pf-step-fill { transform-origin: left; animation-name: pf-step-fill; animation-timing-function: linear; animation-fill-mode: forwards; }
      `}</style>

      {/* Continues the Tracks sky wash + radial glow behind the heading */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[#e3efff] via-[#f5f7fa] to-[#f5f7fa] dark:from-[#0f1b36] dark:via-[#0b0d14] dark:to-[#0b0d14]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[50vmin] w-[110vmin] -translate-x-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(closest-side, rgba(90,166,247,0.28), rgba(90,166,247,0) 70%)",
        }}
      />

      <div className="relative mx-auto max-w-5xl">
        <h2
          className="mx-auto max-w-3xl text-balance text-center font-bold text-[#0a2a72] dark:text-white"
          style={{
            fontFamily: DISPLAY,
            fontSize: "clamp(2.25rem, 5.5vw, 4rem)",
            lineHeight: 1.02,
            letterSpacing: "-0.035em",
          }}
        >
          From skill check to finish date.
        </h2>

        {/* step rail */}
        <ol className="mt-12 grid gap-3 md:grid-cols-3 md:gap-5">
          {STEPS.map((s, i) => {
            const isActive = i === active;
            return (
              <li key={s.title}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-current={isActive ? "step" : undefined}
                  className={`block h-full w-full rounded-2xl px-4 pb-4 pt-3 text-left transition-opacity duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] ${
                    isActive ? "opacity-100" : "opacity-55 hover:opacity-85"
                  }`}
                >
                  <span className="block h-[3px] overflow-hidden rounded-full bg-[#1d6fe0]/20" aria-hidden="true">
                    {isActive && !reduce ? (
                      <span
                        key={`bar-${active}`}
                        className="pf-step-fill block h-full w-full rounded-full bg-[#1d6fe0]"
                        style={{
                          animationDuration: `${STEP_MS}ms`,
                          animationPlayState: playing ? "running" : "paused",
                        }}
                        onAnimationEnd={() => setActive((a) => (a + 1) % STEPS.length)}
                      />
                    ) : (
                      <span
                        className="block h-full rounded-full bg-[#1d6fe0]"
                        style={{ width: isActive || i < active ? "100%" : "0%" }}
                      />
                    )}
                  </span>
                  <span
                    className="mt-4 block text-xl font-semibold text-[#0a2a72] dark:text-white sm:text-2xl"
                    style={{ fontFamily: DISPLAY, letterSpacing: "-0.015em" }}
                  >
                    {s.title}
                  </span>
                  <span className="mt-2 block text-base leading-relaxed text-[#4a6490] dark:text-slate-300 sm:text-lg">
                    {s.body}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        {/* stage */}
        <div
          className="relative mt-8 rounded-[2rem] border border-white/80 bg-white/85 p-6 backdrop-blur-xl transition-shadow duration-700 dark:border-white/10 dark:bg-[#0f1b34]/80 sm:p-10"
          style={{ boxShadow: STEPS[active].glow }}
          aria-live="polite"
        >
          <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
            {!reduce && (
              <button
                type="button"
                onClick={() => setUserPaused((p) => !p)}
                aria-label={userPaused ? "Resume the walkthrough" : "Pause the walkthrough"}
                className="flex items-center gap-1.5 rounded-full border border-[#d8e6fa] bg-white/80 px-3 py-1.5 text-sm text-[#4a6490] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] dark:border-white/10 dark:bg-white/10 dark:text-slate-200"
              >
                {userPaused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
                {userPaused ? "Play" : "Pause"}
              </button>
            )}
          </div>

          <div className="min-h-[22rem] pt-8 sm:pt-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
              >
                <Demo run={inView} reduce={!!reduce} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
