import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Flame, Pause, Play, RotateCcw, Snowflake } from 'lucide-react'

const _m = motion

const STEP_DURATION_MS = 6000

const STEPS = [
  {
    id: 'quiz',
    label: 'Step 01',
    title: 'Answer a short skill check',
    body: 'Six questions: your tracks, experience, five technical checks, weekly hours, and target date.',
  },
  {
    id: 'phases',
    label: 'Step 02',
    title: 'Skip what you already know',
    body: 'Phases you pass are marked mastered. Familiar ones become a faster review. The rest lands on a real calendar.',
  },
  {
    id: 'forge',
    label: 'Step 03',
    title: 'Forge the map',
    body: 'Mark topics done and watch the map heat up from Cold to Forged, with a finish date that updates live.',
  },
]

const QUIZ_OPTIONS = [
  'Not modified',
  'Unauthorized',
  'Server error',
  'Moved permanently',
]

const PHASE_ITEMS = [
  { name: 'Internet fundamentals', target: 'mastered', at: 0.14 },
  { name: 'JavaScript core', target: 'review', at: 0.28 },
  { name: 'Node and Express', target: 'scheduled', at: 0.42 },
  { name: 'Databases', target: 'scheduled', at: 0.54 },
]

const FORGE_TOPICS = [
  { name: 'HTML and CSS', heatingAt: 0.08, forgedAt: 0.20 },
  { name: 'Git basics', heatingAt: 0.26, forgedAt: 0.38 },
  { name: 'REST APIs', heatingAt: 0.44, forgedAt: 1.5 }, // stays heating
  { name: 'Auth', heatingAt: 1.5, forgedAt: 1.5 }, // stays cold
]

const START_DATE_MS = Date.UTC(2027, 3, 28) // 28 Apr 2027
const END_DATE_MS = Date.UTC(2027, 2, 14)   // 14 Mar 2027
const DATE_FMT = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

function clamp01(value) {
  return Math.max(0, Math.min(1, value))
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp01(t), 3)
}

function QuizPanel({ progress }) {
  const isHovered = progress >= 0.16 && progress < 0.29
  const isSelected = progress >= 0.29

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-medium tracking-[0.04em] text-[var(--forge-muted)]">
        <span className="tabular-nums">question 3 of 5</span>
        <span
          className={`tabular-nums transition-opacity duration-300 ${
            isSelected ? 'opacity-100 text-[#0A66C2]' : 'opacity-0'
          }`}
        >
          +1 proficiency
        </span>
      </div>

      <p className="text-base font-medium leading-snug text-[var(--forge-ink)] sm:text-lg">
        What does an HTTP 304 response mean?
      </p>

      <div className="space-y-2.5 pt-1">
        {QUIZ_OPTIONS.map((option, index) => {
          const isAnswer = index === 0
          const showHover = isAnswer && isHovered
          const showSelected = isAnswer && isSelected

          return (
            <div
              key={option}
              className={`flex items-center justify-between rounded-lg border px-4 py-2.5 text-sm transition-all duration-300 ${
                showSelected
                  ? 'border-[#0A66C2] bg-[#0A66C2]/[0.07] font-medium text-[var(--forge-ink)]'
                  : showHover
                  ? 'border-[#0A66C2]/50 bg-black/[0.02] text-[var(--forge-ink)] dark:bg-white/[0.03]'
                  : 'border-black/[0.08] text-[var(--forge-muted)] dark:border-white/[0.08]'
              }`}
            >
              <span>{option}</span>
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full border transition-all duration-300 ${
                  showSelected
                    ? 'scale-100 border-[#0A66C2] bg-[#0A66C2] text-white'
                    : showHover
                    ? 'scale-95 border-[#0A66C2]/60 bg-transparent'
                    : 'scale-90 border-black/15 bg-transparent dark:border-white/15'
                }`}
                aria-hidden="true"
              >
                <Check
                  className={`h-3 w-3 stroke-[2.5] transition-opacity duration-200 ${
                    showSelected ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </span>
            </div>
          )
        })}
      </div>

      <p
        className={`pt-1 text-[11px] font-medium transition-opacity duration-300 ${
          isSelected
            ? 'opacity-100 text-emerald-700 dark:text-emerald-400'
            : 'opacity-40 text-[var(--forge-muted)]'
        }`}
      >
        {isSelected
          ? 'Answer locked — calibrating track difficulty…'
          : 'Selecting answer automatically…'}
      </p>
    </div>
  )
}

function PhasesPanel({ progress }) {
  const hoursSaved = Math.round(easeOutCubic((progress - 0.1) / 0.45) * 28)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-medium tracking-[0.04em] text-[var(--forge-muted)]">
        <span>track calibration</span>
        <span className="tabular-nums text-[#0A66C2]">
          {hoursSaved} hrs skipped
        </span>
      </div>

      <ul className="space-y-2.5 pt-1">
        {PHASE_ITEMS.map(({ name, target, at }) => {
          const revealed = progress >= at
          const state = revealed ? target : 'evaluating'

          const badgeClass =
            state === 'mastered'
              ? 'border-[#0A66C2] bg-[#0A66C2] text-white'
              : state === 'review'
              ? 'border-[var(--forge-heat)] bg-[var(--forge-heat)]/10 text-[var(--forge-heat)]'
              : state === 'scheduled'
              ? 'border-black/[0.12] bg-black/[0.03] text-[var(--forge-ink)] dark:border-white/[0.14] dark:bg-white/[0.05]'
              : 'border-black/[0.08] text-[var(--forge-muted)] opacity-60 dark:border-white/[0.08]'

          const rowClass =
            state === 'mastered'
              ? 'border-[#0A66C2]/30 bg-[#0A66C2]/[0.04]'
              : state === 'review'
              ? 'border-[var(--forge-heat)]/35 bg-[var(--forge-heat)]/[0.04]'
              : 'border-black/[0.08] dark:border-white/[0.08]'

          return (
            <li
              key={name}
              className={`flex items-center justify-between rounded-lg border px-4 py-3 transition-all duration-300 ${rowClass}`}
            >
              <span className="text-sm text-[var(--forge-ink)]">{name}</span>
              <span
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize tracking-[0.04em] tabular-nums transition-all duration-300 ${badgeClass}`}
              >
                {state === 'mastered' && <Check className="h-3 w-3 stroke-[2.5]" />}
                {state}
              </span>
            </li>
          )
        })}
      </ul>

      <p className="pt-1 text-[11px] font-medium text-[var(--forge-muted)] tabular-nums">
        {progress >= 0.56
          ? '1 phase mastered · 1 fast review · 2 scheduled'
          : 'Scoring phases against your skill check…'}
      </p>
    </div>
  )
}

function ForgePanel({ progress }) {
  const heatRatio = easeOutCubic(progress / 0.58)
  const heatPercent = Math.round(heatRatio * 63)
  const currentDateMs = Math.round(
    START_DATE_MS + (END_DATE_MS - START_DATE_MS) * heatRatio
  )

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-medium tracking-[0.04em] text-[var(--forge-muted)]">
        <span>forge status</span>
        <span className="tabular-nums text-[var(--forge-ink)]">
          {heatPercent}% forged
        </span>
      </div>

      {/* Live heat progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
        <div
          className="h-full rounded-full transition-[width,background-color] duration-150"
          style={{
            width: `${heatPercent}%`,
            backgroundColor:
              heatPercent >= 50 ? '#0A66C2' : 'var(--forge-heat)',
          }}
        />
      </div>

      <div className="space-y-2.5 pt-1 text-sm font-medium tabular-nums">
        {FORGE_TOPICS.map(({ name, heatingAt, forgedAt }) => {
          const state =
            progress >= forgedAt
              ? 'forged'
              : progress >= heatingAt
              ? 'heating'
              : 'cold'

          const cardClass =
            state === 'forged'
              ? 'border-[#0A66C2] bg-[#0A66C2] text-white'
              : state === 'heating'
              ? 'border-[var(--forge-heat)] bg-[var(--forge-heat)]/[0.08] text-[var(--forge-ink)]'
              : 'border-black/[0.08] bg-transparent text-[var(--forge-muted)] dark:border-white/[0.08]'

          return (
            <div
              key={name}
              className={`flex items-center justify-between rounded-lg border px-4 py-2.5 transition-all duration-300 ${cardClass}`}
            >
              <span>{name}</span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium capitalize tracking-[0.04em]">
                {state === 'forged' && (
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                )}
                {state === 'heating' && (
                  <Flame className="h-3.5 w-3.5 text-[var(--forge-heat)]" />
                )}
                {state === 'cold' && (
                  <Snowflake className="h-3 w-3 opacity-60" />
                )}
                {state}
              </span>
            </div>
          )
        })}
      </div>

      <div className="flex items-center justify-between border-t border-black/[0.06] pt-3 text-xs font-medium dark:border-white/[0.06]">
        <span className="tracking-[0.04em] text-[var(--forge-muted)]">projected finish</span>
        <span
          className={`tabular-nums font-medium transition-colors duration-300 ${
            heatPercent >= 55 ? 'text-[#0A66C2]' : 'text-[var(--forge-ink)]'
          }`}
        >
          {DATE_FMT.format(currentDateMs)}
        </span>
      </div>
    </div>
  )
}

const PANELS = [QuizPanel, PhasesPanel, ForgePanel]

export default function HowItWorksPinned() {
  const sectionRef = useRef(null)
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  )
  const [inView, setInView] = useState(false)
  const [activeStep, setActiveStep] = useState(0)
  const [stepProgress, setStepProgress] = useState(0)
  const [isHovered, setIsHovered] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [userPaused, setUserPaused] = useState(false)
  const [playNonce, setPlayNonce] = useState(0)

  const elapsedRef = useRef(0)

  // Listen for OS reduced-motion changes
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (e) => setReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Start the story once the section scrolls into view
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
        }
      },
      { threshold: 0.3 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const isRunning =
    inView && !reducedMotion && !isHovered && !isFocused && !userPaused

  // Single rAF loop drives both the active step's progress bar and the card's mini demo
  useEffect(() => {
    if (!isRunning) return

    let frameId = 0
    let lastTime = performance.now()

    const tick = (now) => {
      const delta = Math.min(now - lastTime, 100) // guard against tab-switch jumps
      lastTime = now
      elapsedRef.current += delta

      const nextProgress = elapsedRef.current / STEP_DURATION_MS
      if (nextProgress >= 1) {
        elapsedRef.current = 0
        setStepProgress(0)
        setActiveStep((prev) => (prev + 1) % STEPS.length)
        return
      }

      setStepProgress(nextProgress)
      frameId = requestAnimationFrame(tick)
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [isRunning, activeStep, playNonce])

  const jumpToStep = (index) => {
    elapsedRef.current = 0
    setActiveStep(index)
    setStepProgress(reducedMotion ? 1 : 0)
    setPlayNonce((n) => n + 1)
  }

  const handleReplay = () => {
    elapsedRef.current = 0
    setActiveStep(0)
    setUserPaused(false)
    setStepProgress(reducedMotion ? 1 : 0)
    setPlayNonce((n) => n + 1)
  }

  const handleStepKeyDown = (e, index) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault()
      jumpToStep((index + 1) % STEPS.length)
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault()
      jumpToStep((index - 1 + STEPS.length) % STEPS.length)
    }
  }

  const visualProgress = reducedMotion ? 1 : stepProgress
  const ActivePanel = PANELS[activeStep]

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      aria-labelledby="how-title"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setIsFocused(false)
        }
      }}
      className="relative bg-[var(--forge-canvas)] px-6 py-20 sm:py-24"
    >
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 md:grid-cols-2 md:gap-12">
        {/* Left: Static 3-step auto-playing stepper with progress bar */}
        <div>
          <h2
            id="how-title"
            className="font-display text-3xl font-semibold tracking-tight text-[var(--forge-ink)] md:text-5xl"
          >
            From skill check to finish date.
          </h2>

          <div
            role="tablist"
            aria-label="How PathForge works"
            className="mt-10 space-y-2"
          >
            {STEPS.map((step, index) => {
              const isActive = index === activeStep
              const barScale = isActive
                ? visualProgress
                : index < activeStep
                ? 1
                : 0

              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  id={`how-tab-${step.id}`}
                  aria-selected={isActive}
                  aria-controls="how-demo-panel"
                  onClick={() => jumpToStep(index)}
                  onKeyDown={(e) => handleStepKeyDown(e, index)}
                  className={`group relative w-full overflow-hidden rounded-xl border px-5 py-4 pl-6 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2] ${
                    isActive
                      ? 'border-black/[0.12] bg-[var(--forge-card)] dark:border-white/[0.14]'
                      : 'border-transparent bg-transparent hover:border-black/[0.06] hover:bg-black/[0.02] dark:hover:border-white/[0.08] dark:hover:bg-white/[0.02]'
                  }`}
                >
                  {/* Vertical rail + thin filling bar */}
                  <span
                    className="absolute bottom-3 left-0 top-3 w-0.5 rounded-full bg-black/[0.08] dark:bg-white/[0.08]"
                    aria-hidden="true"
                  />
                  <span
                    className="absolute bottom-3 left-0 top-3 w-0.5 origin-top rounded-full bg-[#0A66C2] transition-opacity duration-200"
                    style={{
                      transform: `scaleY(${barScale})`,
                      opacity: isActive || index < activeStep ? 1 : 0,
                    }}
                    aria-hidden="true"
                  />

                  <p className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--forge-muted)] tabular-nums">
                    {step.label}
                  </p>
                  <h3
                    className={`mt-1 font-display text-lg font-medium transition-colors ${
                      isActive
                        ? 'text-[var(--forge-ink)]'
                        : 'text-[var(--forge-muted)] group-hover:text-[var(--forge-ink)]'
                    }`}
                  >
                    {step.title}
                  </h3>
                  <p
                    className={`mt-1 max-w-md text-sm leading-relaxed transition-opacity ${
                      isActive
                        ? 'text-[var(--forge-muted)] opacity-100'
                        : 'text-[var(--forge-muted)] opacity-70'
                    }`}
                  >
                    {step.body}
                  </p>
                </button>
              )
            })}
          </div>
        </div>

        {/* Right: Crossfading card running each step's live mini demo */}
        <div
          id="how-demo-panel"
          role="tabpanel"
          aria-labelledby={`how-tab-${STEPS[activeStep].id}`}
          className="rounded-xl border border-black/[0.08] bg-[var(--forge-card)] p-6 dark:border-white/[0.08]"
        >
          {/* Card header with status & Replay / Pause controls */}
          <div className="mb-5 flex items-center justify-between border-b border-black/[0.06] pb-3 dark:border-white/[0.06]">
            <span className="text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--forge-muted)] tabular-nums">
              Live preview · {STEPS[activeStep].label}
            </span>

            <div className="flex items-center gap-1.5">
              {!reducedMotion && (
                <button
                  type="button"
                  onClick={() => setUserPaused((p) => !p)}
                  aria-pressed={userPaused}
                  aria-label={userPaused ? 'Resume demo' : 'Pause demo'}
                  className="inline-flex items-center gap-1 rounded-md border border-black/[0.08] px-2 py-1 text-[10px] font-medium tracking-[0.04em] text-[var(--forge-muted)] transition-colors hover:border-[#0A66C2]/40 hover:text-[var(--forge-ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2] dark:border-white/[0.08]"
                >
                  {userPaused ? (
                    <>
                      <Play className="h-3 w-3" />
                      Play
                    </>
                  ) : (
                    <>
                      <Pause className="h-3 w-3" />
                      {isHovered || isFocused ? 'Paused' : 'Pause'}
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleReplay}
                aria-label="Replay demo from step 1"
                className="inline-flex items-center gap-1 rounded-md border border-black/[0.08] px-2 py-1 text-[10px] font-medium tracking-[0.04em] text-[var(--forge-muted)] transition-colors hover:border-[#0A66C2]/40 hover:text-[var(--forge-ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0A66C2] dark:border-white/[0.08]"
              >
                <RotateCcw className="h-3 w-3" />
                Replay
              </button>
            </div>
          </div>

          <div className="min-h-[300px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${activeStep}-${playNonce}`}
                initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
              >
                <ActivePanel progress={visualProgress} />
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Thin bottom progress bar synced to active step */}
          <div className="mt-5 h-0.5 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
            <div
              className="h-full w-full origin-left bg-[#0A66C2]"
              style={{ transform: `scaleX(${visualProgress})` }}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
