import { useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { ChevronDown } from 'lucide-react'

const _m = motion

const FAQS = [
  {
    q: 'Is PathForge completely free?',
    a: 'Yes. PathForge itself is 100% free and open source under the MIT license, and every core roadmap phase is packed with free videos and official docs. Each track also lists optional paid courses at the end if you prefer a structured certification.',
  },
  {
    q: 'Do I need to create an account to use it?',
    a: 'No. You can start exploring roadmaps, check off completed topics, and take the quiz immediately as a guest. All your data is saved in your browser via localStorage. Sign in with Google only if you want to sync your progress across different devices.',
  },
  {
    q: 'How is the personalized roadmap generated? Is it an AI/LLM?',
    a: 'The core roadmap uses deterministic, testable scoring logic — not an LLM. For non-beginners, answering every skill-check question for a phase correctly marks it "mastered" and skips it; partial answers flag it for "review" at half the hours, and zero correct keeps it as "learn" on your calendar. Optional Gemini AI sits on top to generate a study brief and portfolio project ideas without touching your schedule or verified links.',
  },
  {
    q: 'Can I switch or explore multiple engineering tracks?',
    a: 'Yes. You can explore all 10 tracks simultaneously (Frontend Dev, Backend Dev, AI / ML, DevOps & Cloud, Cyber Security, UX / UI Design, Data Science, Mobile Dev, Cloud & Infra, and Blockchain / Web3) and switch between them anytime from the catalog.',
  },
  {
    q: 'What happens to my guest progress when I sign in?',
    a: 'Your guest progress is automatically and seamlessly merged into your account on your first sign-in. You never lose any checked topics or quiz results.',
  },
  {
    q: 'Are there resources available in Hindi?',
    a: 'Yes. PathForge features an optional resource language filter allowing you to toggle or combine high-quality verified Hindi video tutorials with official English documentation.',
  },
  {
    q: 'How does The Forge map view work?',
    a: 'The Forge is an interactive left-to-right node tree with smooth pan and zoom (0.4x to 1.6x), a minimap, and keyboard navigation. Phase hubs connect along a central trunk rail, while topics branch above and below with cubic-bezier curves that reflect their Cold, Heating, or Forged state.',
  },
]

function FAQItem({ q, a }) {
  const [open, setOpen] = useState(false)
  const id = q.toLowerCase().replace(/\W+/g, '-')

  return (
    <div className="border-b border-[#cfe2fb]/70 dark:border-white/[0.06] last:border-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={`faq-${id}`}
        className="w-full flex items-center justify-between gap-4 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] rounded group"
      >
        <span className="text-sm font-semibold text-[#0a2a72] dark:text-white group-hover:text-[#1146b8] transition-colors">
          {q}
        </span>
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-white shadow-[0_6px_14px_-6px_rgba(17,70,184,0.75)] transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
          style={{ background: 'linear-gradient(160deg, #5aa6f7 0%, #1146b8 100%)' }}
        >
          <ChevronDown className="w-4 h-4" strokeWidth={2} />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`faq-${id}`}
            key="answer"
            role="region"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            <p className="pb-4 text-xs sm:text-sm text-[#4a6490] dark:text-white/65 leading-relaxed pr-6">
              {a}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function FAQ() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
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

      <div className="max-w-2xl mx-auto">
        <div className="mb-10 text-center">
          <p className="tabular-nums text-xs text-[#1146b8] dark:text-[#9cc9ff] uppercase tracking-[0.04em] mb-2 font-semibold">
            FAQ
          </p>
          <h2
            id="faq-heading"
            className="font-display text-2xl sm:text-4xl font-bold text-[#0a2a72] dark:text-white tracking-tight"
          >
            Frequently asked questions
          </h2>
        </div>
        <div className="rounded-3xl border border-[#cfe2fb] dark:border-white/10 bg-white/75 dark:bg-white/[0.04] backdrop-blur-md divide-y divide-[#cfe2fb]/70 dark:divide-white/[0.06] px-5 sm:px-7 shadow-[0_18px_40px_-26px_rgba(17,70,184,0.45)]">
          {FAQS.map((item) => (
            <FAQItem key={item.q} {...item} />
          ))}
        </div>
      </div>
    </section>
  )
}
