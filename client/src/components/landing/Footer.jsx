// client/src/components/landing/Footer.jsx
// "Dusk at the forge": a pale top with the brand and links, a dusk sky below with
// drifting clouds and rising embers, and a giant frosted-glass PathForge wordmark
// sinking into an ember-colored haze.
//
// No video needed. If you later make a looping dusk video, pass it as videoSrc (and poster).

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "motion/react";
import { FIELDS as fields } from "../../data/fields";

const DISPLAY = "var(--font-display, 'Bricolage Grotesque'), ui-sans-serif, system-ui, sans-serif";
const EMBER_COLORS = ["#ff8a3d", "#ffc857", "#ff5d73"];

/* ---------- Embers: small particles that rise from the bottom and fade ---------- */

function Embers({ active }) {
  const canvasRef = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reduce) return;
    const ctx = canvas.getContext("2d");
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth * dpr;
      h = canvas.clientHeight * dpr;
      canvas.width = w;
      canvas.height = h;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const spawn = (anywhere) => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : h + Math.random() * h * 0.2,
      r: (1 + Math.random() * 2.2) * dpr,
      vy: (0.25 + Math.random() * 0.6) * dpr,
      phase: Math.random() * Math.PI * 2,
      sway: 0.2 + Math.random() * 0.5,
      color: EMBER_COLORS[Math.floor(Math.random() * EMBER_COLORS.length)],
    });
    const embers = Array.from({ length: 46 }, () => spawn(true));

    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      for (const e of embers) {
        e.y -= e.vy;
        e.phase += 0.012;
        e.x += Math.sin(e.phase) * e.sway * dpr * 0.5;
        const a = Math.max(0, e.y / h); // bright near the bottom, fading as it rises
        if (e.y < h * 0.12) Object.assign(e, spawn(false));
        ctx.fillStyle = e.color;
        ctx.globalAlpha = a * 0.16;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = a * 0.95;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    if (active) frame();
    else ctx.clearRect(0, 0, w, h);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [active, reduce]);

  return <canvas ref={canvasRef} aria-hidden="true" className="h-full w-full" />;
}

/* ---------- Dusk clouds ---------- */

const PUFFS = [
  [0, 38, 34, 62],
  [18, 16, 38, 84],
  [40, 0, 40, 100],
  [62, 14, 36, 86],
  [80, 36, 30, 64],
];

function DuskCloud({ className, duration, delay = 0 }) {
  return (
    <div
      aria-hidden="true"
      className={`pf-dusk-cloud absolute ${className}`}
      style={{ animationDuration: `${duration}s`, animationDelay: `${delay}s` }}
    >
      {PUFFS.map(([l, t, w, h], i) => (
        <span
          key={i}
          className="absolute block rounded-full"
          style={{
            left: `${l}%`,
            top: `${t}%`,
            width: `${w}%`,
            height: `${h}%`,
            background:
              "radial-gradient(closest-side, rgba(255,214,232,0.55) 0%, rgba(255,214,232,0.28) 50%, rgba(255,214,232,0) 100%)",
          }}
        />
      ))}
    </div>
  );
}

/* ---------- Footer ---------- */

function Column({ title, children }) {
  return (
    <nav aria-label={title}>
      <h3
        className="text-lg font-semibold text-[#0a2a72] dark:text-white"
        style={{ fontFamily: DISPLAY, letterSpacing: "-0.02em" }}
      >
        {title}
      </h3>
      <ul className="mt-5 grid gap-3.5 text-[1.0625rem] text-[#35507f] dark:text-white/75">{children}</ul>
    </nav>
  );
}

const linkCls = "transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] rounded";

export default function Footer({
  githubUrl = "https://github.com/gouthamkulall615-art/PathForge",
  startTo = "/login",
  author = "Goutham M",
  videoSrc,
  poster,
}) {
  const rootRef = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const topics = fields.reduce((n, f) => n + (f.phases ?? []).reduce((m, p) => m + (p.topics?.length ?? 0), 0), 0);
  const resources = fields.reduce((n, f) => n + (f.phases ?? []).reduce((m, p) => m + (p.resources?.length ?? 0), 0), 0);

  const chip =
    "inline-flex items-center gap-2 rounded-full border border-[#0a2a72]/15 bg-white/60 px-3.5 py-1.5 text-sm font-medium text-[#0a2a72] dark:border-white/15 dark:bg-white/10 dark:text-white";

  return (
    <footer
      ref={rootRef}
      className="relative isolate overflow-hidden bg-[var(--paper)] [--paper:#f5f7fa] dark:[--paper:#0b0d14]"
    >
      <style>{`
        @keyframes pf-dusk-drift { from { transform: translate3d(-8%,0,0); } to { transform: translate3d(8%,0,0); } }
        .pf-dusk-cloud { animation: pf-dusk-drift 90s ease-in-out infinite alternate; will-change: transform; }
        @media (prefers-reduced-motion: reduce) { .pf-dusk-cloud { animation: none; } }
      `}</style>

      {/* Content: sits cleanly on the pale paper top across all screen sizes */}
      <div className="relative z-[3] mx-auto grid max-w-6xl gap-x-10 gap-y-12 px-6 pb-10 pt-16 sm:grid-cols-2 sm:pb-14 sm:pt-20 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:pb-10 lg:pt-24">
        <div className="sm:col-span-2 lg:col-span-1">
          <Link to="/" className="inline-flex items-center gap-3 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0]" aria-label="PathForge home">
            <img
              src="/favicon.png"
              alt=""
              aria-hidden="true"
              className="h-10 w-10 rounded-full object-cover shadow-[0_6px_16px_-6px_rgba(17,70,184,0.9)] ring-1 ring-[#0a2a72]/15 dark:ring-white/25"
            />
            <span className="text-[1.375rem] font-semibold text-[#0a2a72] dark:text-white" style={{ fontFamily: DISPLAY, letterSpacing: "-0.02em" }}>
              PathForge
            </span>
          </Link>

          <h2
            className="mt-6 text-3xl font-semibold text-[#0a2a72] dark:text-white"
            style={{ fontFamily: DISPLAY, letterSpacing: "-0.035em", lineHeight: 1.1 }}
          >
            Forge your engineering path.
          </h2>
          <p className="mt-3 max-w-sm text-[1.0625rem] leading-relaxed text-[#4a6490] dark:text-white/65">
            Skill-checked roadmaps for ten engineering tracks, with free videos and docs for every step.
          </p>

          <Link
            to={startTo}
            onClick={(e) => {
              if (startTo === "/#tracks" && typeof window !== "undefined" && window.location.pathname === "/") {
                e.preventDefault();
                document.getElementById("tracks")?.scrollIntoView({ behavior: "smooth" });
              }
            }}
            className="mt-6 inline-flex h-12 items-center rounded-full px-7 text-base font-semibold text-white shadow-[0_10px_24px_-10px_rgba(17,70,184,0.9)] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d6fe0] focus-visible:ring-offset-2"
            style={{ background: "linear-gradient(160deg, #3b8ff2 0%, #1146b8 100%)" }}
          >
            Start forging
          </Link>

          <p className="mt-7 text-sm text-[#6a80a8] dark:text-white/50">© 2026 PathForge. Open source.</p>
          <p className="mt-2 text-sm font-medium text-[#35507f] dark:text-white/70">Built with 💙 by {author}</p>

          <ul className="mt-5 flex flex-wrap gap-2" aria-label="PathForge in numbers">
            <li className={chip}>
              <span className="h-1.5 w-1.5 rounded-full bg-[#2fb36a] shadow-[0_0_0_3px_rgba(47,179,106,0.2)]" aria-hidden="true" />
              Free to use
            </li>
            <li className={chip}>{fields.length} tracks</li>
            <li className={chip}>{topics} topics</li>
            <li className={chip}>{resources} resources</li>
          </ul>
        </div>

        <Column title="Explore">
          {[
            ["Tracks", "#tracks"],
            ["How it works", "#how-it-works"],
            ["Features", "#features"],
            ["FAQ", "#faq"],
          ].map(([label, href]) => (
            <li key={label}>
              <a href={href} className={linkCls}>{label}</a>
            </li>
          ))}
        </Column>

        <Column title="Tracks">
          {fields.slice(0, 5).map((f) => {
            const name = f.name ?? f.title;
            return (
              <li key={f.id}>
                <Link to={`/tracks/${f.id}`} className={linkCls}>{name}</Link>
              </li>
            );
          })}
          <li>
            <a href="#tracks" className={linkCls}>All {fields.length} tracks</a>
          </li>
        </Column>

        <Column title="Project">
          <li><a href={githubUrl} target="_blank" rel="noopener noreferrer" className={linkCls}>GitHub</a></li>
          <li><a href={`${githubUrl.replace(/\/$/, "")}/issues`} target="_blank" rel="noopener noreferrer" className={linkCls}>Report an issue</a></li>
          <li><a href={githubUrl} target="_blank" rel="noopener noreferrer" className={linkCls}>Contribute a resource</a></li>
        </Column>
      </div>

      {/* Stage: dedicated dusk sky zone underneath the links so it stays large on mobile and never washes out link text */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative h-[22rem] w-full overflow-hidden sm:h-[25rem] lg:h-[26rem]"
      >
        {videoSrc && (
          <video
            className="absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: "50% 100%", transform: "translateY(9%)" }}
            src={videoSrc}
            poster={poster}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, var(--paper) 0%, #cfe0fb 22%, #7fb0f5 44%, #3563c9 66%, #1a2f7a 86%, #2a2466 100%)",
            opacity: videoSrc ? 0.35 : 1,
          }}
        />
        {/* ember glow on the horizon */}
        <div
          className="absolute inset-x-0 bottom-0 h-[78%]"
          style={{
            background:
              "radial-gradient(75% 88% at 50% 100%, rgba(255,138,61,0.58) 0%, rgba(255,93,115,0.28) 45%, rgba(255,93,115,0) 76%)",
          }}
        />
        <DuskCloud className="left-[-12%] bottom-[38%] h-28 w-[24rem] sm:left-[-6%] sm:h-36 sm:w-[32rem]" duration={110} />
        <DuskCloud className="right-[-14%] bottom-[52%] h-24 w-[22rem] sm:right-[-8%] sm:h-32 sm:w-[28rem]" duration={140} delay={-50} />
        <DuskCloud className="left-[28%] bottom-[26%] h-24 w-[20rem] sm:left-[34%] sm:h-28 sm:w-[26rem]" duration={125} delay={-25} />

        {/* Giant frosted-glass wordmark */}
        <p
          className="absolute left-1/2 z-[1] m-0 select-none whitespace-nowrap font-bold"
          style={{
            fontFamily: DISPLAY,
            fontSize: "clamp(3.75rem, 19.5vw, 18rem)",
            lineHeight: 0.78,
            letterSpacing: "-0.045em",
            bottom: "-0.3vw",
            transform: "translateX(-50%)",
            color: "rgb(232 234 250 / .4)",
            background:
              "linear-gradient(to bottom, rgb(255 255 255 / .85), rgb(214 218 246 / .38) 48%, rgb(255 255 255 / .65))",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            WebkitTextFillColor: "transparent",
            filter: "drop-shadow(0 -1px 0 rgb(255 255 255 / .55)) drop-shadow(0 0 18px rgb(255 190 160 / .5))",
          }}
        >
          PathForge
        </p>

        {/* Embers rise in front of the wordmark */}
        <div className="absolute inset-0 z-[2]">
          <Embers active={inView} />
        </div>

        {/* Ember haze the wordmark sinks into */}
        <div
          className="absolute inset-x-0 bottom-0 z-[2]"
          style={{
            height: "clamp(2rem, 8.5vw, 6.75rem)",
            background:
              "linear-gradient(to top, #ffb98a 0%, rgb(255 185 138 / .55) 35%, rgb(255 185 138 / 0) 100%)",
          }}
        />
      </div>
    </footer>
  );
}
