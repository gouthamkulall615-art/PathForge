import { useState, useRef, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { gsap } from '../../lib/gsapSetup'
import { parseDuration } from '../../lib/parseDuration'
import { FIELDS } from '../../data/fields'
import { CheckCircle2, Circle, Clock, Calendar } from 'lucide-react'

const _m = motion

const HOURS_OPTIONS = [5, 10, 20]

function addDays(date, days) {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

export default function Calibrator() {
  const track = useMemo(
    () => FIELDS.find((f) => f.id === 'fullstack') || FIELDS[0],
    []
  )
  const phases = useMemo(() => track.phases.slice(0, 4), [track])

  // Known phases state: default phase 1 mastered to demonstrate the concept
  const [knownPhases, setKnownPhases] = useState(() => new Set([phases[0]?.id]))
  const [hoursPerWeek, setHoursPerWeek] = useState(10)

  // Toggle phase mastery
  const togglePhase = (phaseId) => {
    setKnownPhases((prev) => {
      const next = new Set(prev)
      if (next.has(phaseId)) next.delete(phaseId)
      else next.add(phaseId)
      return next
    })
  }

  // Calculate total hours and projected finish date using real durations
  const { totalHours, totalWeeks } = useMemo(() => {
    let hours = 0
    let weeks = 0
    phases.forEach((p) => {
      const isMastered = knownPhases.has(p.id)
      if (!isMastered) {
        const { baseHours } = parseDuration(p.duration)
        hours += baseHours
        weeks += Math.max(1, Math.ceil(baseHours / hoursPerWeek))
      }
    })
    return { totalHours: hours, totalWeeks: weeks }
  }, [phases, knownPhases, hoursPerWeek])

  const finishDateStr = useMemo(() => {
    const target = addDays(new Date(), totalWeeks * 7)
    return target.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }, [totalWeeks])

  // GSAP animated hours counter directly writing to DOM ref (no per-frame React re-render)
  const hoursRef = useRef(null)
  const prevHoursRef = useRef(totalHours)

  useEffect(() => {
    const proxy = { val: prevHoursRef.current }
    const tween = gsap.to(proxy, {
      val: totalHours,
      duration: 0.45,
      ease: 'power2.out',
      onUpdate: () => {
        if (hoursRef.current) {
          hoursRef.current.textContent = `${Math.round(proxy.val)} hrs`
        }
      },
    })
    prevHoursRef.current = totalHours
    return () => tween.kill()
  }, [totalHours])

  return (
    <section
      id="calibrator"
      aria-labelledby="calibrator-title"
      className="relative isolate overflow-hidden py-24 px-4 sm:px-6"
    >
      {/* Sky wash & radial blue glow matching TracksGrid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-[#e3efff] via-[#f5f7fa] to-[#f5f7fa] dark:from-[#0f1b36] dark:via-[#0b0d14] dark:to-[#0b0d14]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 -z-10 h-[50vmin] w-[110vmin] -translate-x-1/2 rounded-full"
        style={{
          background:
            'radial-gradient(closest-side, rgba(90,166,247,0.28), rgba(90,166,247,0) 70%)',
        }}
      />

      <div className="max-w-5xl mx-auto">
        <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="tabular-nums text-xs text-[#1146b8] dark:text-[#9cc9ff] uppercase tracking-[0.04em] mb-2 font-semibold">
              Interactive Calibrator
            </p>
            <h2
              id="calibrator-title"
              className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#0a2a72] dark:text-white"
            >
              Test out what you know. Recalibrate in real time.
            </h2>
            <p className="mt-3 text-sm text-[#35507f] dark:text-white/70 max-w-xl leading-relaxed">
              Toggle phases you have already mastered. The finish date and total study commitment
              recompute dynamically using PathForge&apos;s deterministic scheduling engine.
            </p>
          </div>

          {/* Weekly Hours Segmented Control */}
          <div className="flex flex-col gap-2 shrink-0">
            <span className="font-medium tabular-nums text-[10px] text-[#4a6490] dark:text-white/60 uppercase tracking-[0.04em]">
              Study Pace Commitment
            </span>
            <div className="flex p-1 rounded-2xl border border-[#cfe2fb] dark:border-white/10 bg-white/75 dark:bg-white/[0.04] backdrop-blur-md shadow-[0_8px_24px_-16px_rgba(17,70,184,0.35)] relative">
              {HOURS_OPTIONS.map((h) => {
                const active = hoursPerWeek === h
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setHoursPerWeek(h)}
                    className={`relative px-3.5 py-1.5 text-xs tabular-nums tracking-[0.04em] font-medium rounded-xl transition-colors z-10 ${
                      active ? 'text-white' : 'text-[#4a6490] hover:text-[#0a2a72] dark:text-white/65 dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="calibrator-hours"
                        className="absolute inset-0 rounded-xl -z-10 shadow-[0_8px_20px_-8px_rgba(17,70,184,0.8)]"
                        style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      />
                    )}
                    {h} hrs/wk
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Calibrator Card */}
        <div className="rounded-3xl border border-[#cfe2fb] dark:border-white/10 bg-white/75 dark:bg-white/[0.04] backdrop-blur-md shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)] overflow-hidden">
          {/* Header Strip with Metrics */}
          <div className="px-6 py-4 border-b border-[#cfe2fb]/80 dark:border-white/10 bg-[#e3efff]/50 dark:bg-white/[0.03] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="tabular-nums text-xs font-semibold text-[#0a2a72] dark:text-white uppercase tracking-[0.04em]">
                {track.name} Track
              </span>
              <span className="w-px h-3.5 bg-[#1146b8]/20 dark:bg-white/15" />
              <span className="font-medium tabular-nums text-xs text-[#4a6490] dark:text-white/65">
                {knownPhases.size} of {phases.length} phases mastered
              </span>
            </div>

            <div className="flex items-center gap-6">
              <div className="text-right">
                <span className="font-medium tabular-nums text-[10px] text-[#4a6490] dark:text-white/60 uppercase tracking-[0.04em] block">
                  Remaining Study
                </span>
                <span
                  ref={hoursRef}
                  className="text-xs sm:text-sm font-semibold text-[#1146b8] dark:text-[#9cc9ff] tabular-nums"
                >
                  {totalHours} hrs
                </span>
              </div>
              <div className="text-right border-l border-[#cfe2fb] dark:border-white/10 pl-6">
                <span className="font-medium tabular-nums text-[10px] text-[#4a6490] dark:text-white/60 uppercase tracking-[0.04em] block">
                  Projected Finish
                </span>
                <span className="text-xs sm:text-sm font-semibold text-[#0a2a72] dark:text-white tabular-nums flex items-center gap-1.5">
                  <span
                    className="inline-flex h-5 w-5 items-center justify-center rounded-md text-white shadow-[0_6px_14px_-6px_rgba(17,70,184,0.8)]"
                    style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
                  >
                    <Calendar className="w-3 h-3" />
                  </span>
                  {finishDateStr}
                </span>
              </div>
            </div>
          </div>

          {/* Phases List with Interactive "I already know this" Toggles */}
          <div className="p-6 divide-y divide-[#cfe2fb]/70 dark:divide-white/[0.06]">
            {phases.map((phase, idx) => {
              const isMastered = knownPhases.has(phase.id)

              return (
                <div
                  key={phase.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-4 group"
                >
                  <div className="flex items-start gap-4">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-semibold tabular-nums text-white shadow-[0_8px_18px_-8px_rgba(17,70,184,0.75)]"
                      style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
                    >
                      0{idx + 1}
                    </span>

                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h3 className="font-display text-sm font-semibold text-[#0a2a72] dark:text-white">
                          {phase.name}
                        </h3>

                        {isMastered ? (
                          <span className="inline-flex items-center gap-1 tabular-nums tracking-[0.04em] text-[10px] px-2.5 py-0.5 rounded-full bg-[#1146b8] text-white font-medium">
                            <CheckCircle2 className="w-3 h-3" />
                            mastered
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 tabular-nums tracking-[0.04em] text-[10px] px-2.5 py-0.5 rounded-full bg-[#e3efff] text-[#1146b8] dark:bg-white/10 dark:text-[#9cc9ff] font-medium">
                            <Clock className="w-3 h-3" />
                            scheduled · {phase.duration}
                          </span>
                        )}
                      </div>

                      {/* Collapsible topic preview */}
                      <AnimatePresence initial={false}>
                        {!isMastered && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <p className="text-xs text-[#4a6490] dark:text-white/65 max-w-lg leading-relaxed pt-1">
                              Topics:{' '}
                              {phase.topics
                                .slice(0, 3)
                                .map((t) => (typeof t === 'string' ? t : t.name))
                                .join(' · ')}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Toggle Button */}
                  <div className="flex items-center justify-end pl-12 md:pl-0 shrink-0">
                    <button
                      type="button"
                      onClick={() => togglePhase(phase.id)}
                      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-medium tabular-nums tracking-[0.04em] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] ${
                        isMastered
                          ? 'border-[#5aa6f7]/60 bg-[#e3efff] text-[#1146b8] dark:bg-white/10 dark:text-[#9cc9ff]'
                          : 'border-[#cfe2fb] bg-white/80 text-[#4a6490] hover:border-[#5aa6f7] hover:text-[#0a2a72] dark:border-white/10 dark:bg-white/[0.04] dark:text-white/65 dark:hover:text-white'
                      }`}
                    >
                      {isMastered ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#1146b8] dark:text-[#9cc9ff]" />
                          <span>Known (tested out)</span>
                        </>
                      ) : (
                        <>
                          <Circle className="w-3.5 h-3.5 text-[#1146b8]/70 dark:text-[#9cc9ff]/70" />
                          <span>I already know this</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
