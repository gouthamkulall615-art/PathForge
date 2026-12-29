// client/src/components/landing/PaperPlaneTrail.jsx
// A paper plane that flies down the page as you scroll. It wiggles, loops a few times,
// and leaves three colored ribbons behind it that fade out into a comet tail.
//
// Usage (Landing.jsx): put it as the FIRST child of a relatively positioned wrapper
// that holds all your sections, and that wrapper should start at the very top of the page.
//
//   <div className="relative">
//     <PaperPlaneTrail />
//     <Hero /> ... <Footer />
//   </div>
//
// It is decorative only: pointer-events are off, it sits under the navbar, and it does
// not render at all on small screens or when the user prefers reduced motion.

import { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

const RIBBONS = [
  { color: "#ff5d73", offset: -14, width: 4 }, // coral
  { color: "#ff8a3d", offset: 0, width: 4 }, // ember
  { color: "#ffc857", offset: 14, width: 4 }, // amber
];

/* Builds the flight path as sampled points, with a few loop-the-loops. */
function buildPath(W, H) {
  const isMobile = W < 640;
  const R = isMobile ? Math.max(24, Math.min(44, W * 0.09)) : Math.max(36, Math.min(70, W * 0.05));
  const amp = isMobile ? W * 0.34 : W * 0.3; // how far the path sways left and right
  const offsetScale = isMobile ? 0.55 : 1;
  const ribbonWidth = isMobile ? 3 : 4;
  const cx = W / 2;
  const waves = Math.max(2.2, H / 1700);
  const loops = [0.2, 0.48, 0.76].map((f) => f * H);
  const k = 2.6; // bigger = tighter loops

  const pts = [];
  const step = isMobile ? 12 : 8;
  for (let s = -40; s <= H + 40; s += step) {
    const base = cx + amp * Math.sin((s / H) * Math.PI * 2 * waves);
    let env = 0;
    for (const c of loops) env += Math.exp(-Math.pow((s - c) / (R * 2.2), 2));
    env = Math.min(1, env);
    const phi = (s / R) * k;
    pts.push({
      x: base + env * R * (Math.cos(phi) - 1),
      y: s + env * R * Math.sin(phi),
    });
  }

  // cumulative arc length, for the dash-based trail
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }

  // one offset copy of the path per ribbon, pushed sideways along the normal
  const ribbons = RIBBONS.map(({ offset }) =>
    pts
      .map((p, i) => {
        const a = pts[Math.max(0, i - 1)];
        const b = pts[Math.min(pts.length - 1, i + 1)];
        const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const nx = -(b.y - a.y) / len;
        const ny = (b.x - a.x) / len;
        const scaled = offset * offsetScale;
        return `${i === 0 ? "M" : "L"}${(p.x + nx * scaled).toFixed(1)} ${(p.y + ny * scaled).toFixed(1)}`;
      })
      .join(" ")
  );

  return { pts, cum, total: cum[cum.length - 1], ribbons, ribbonWidth, isMobile };
}

export default function PaperPlaneTrail({ tail = 1400, minWidth = 0 }) {
  const reduce = useReducedMotion();
  const rootRef = useRef(null);
  const planeRef = useRef(null);
  const pathRefs = useRef([]);
  const geo = useRef(null);
  const renderRef = useRef(() => {});
  const [size, setSize] = useState({ W: 0, H: 0 });

  // Track the size of the page wrapper without inflating its scrollHeight
  useEffect(() => {
    if (reduce) return;
    const parent = rootRef.current?.parentElement;
    if (!parent) return;
    const measure = () => {
      const W = parent.clientWidth;
      const H = parent.clientHeight;
      setSize((prev) => (prev.W === W && prev.H === H ? prev : { W, H }));
    };
    const frameId = requestAnimationFrame(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(parent);
    return () => {
      cancelAnimationFrame(frameId);
      ro.disconnect();
    };
  }, [reduce]);

  // Rebuild the flight path whenever the size changes
  const pathData = useMemo(() => {
    const { W, H } = size;
    if (reduce || !W || !H || W < minWidth) return null;
    return buildPath(W, H);
  }, [size, minWidth, reduce]);

  // Scroll -> eased progress -> plane position and trail
  useEffect(() => {
    if (reduce) return;
    let target = 0;
    let shown = 0;
    let raf = 0;

    const draw = (p) => {
      const g = geo.current;
      const plane = planeRef.current;
      if (!g || !plane) return;
      const n = g.pts.length;
      const f = p * (n - 1);
      const i = Math.floor(f);
      const j = Math.min(n - 1, i + 1);
      const t = f - i;
      const x = g.pts[i].x + (g.pts[j].x - g.pts[i].x) * t;
      const y = g.pts[i].y + (g.pts[j].y - g.pts[i].y) * t;
      const a = g.pts[Math.max(0, i - 1)];
      const b = g.pts[Math.min(n - 1, i + 2)];
      const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      plane.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${angle}deg)`;

      const effectiveTail = g.isMobile ? Math.min(tail, 850) : tail;
      const dist = g.cum[i] + (g.cum[j] - g.cum[i]) * t;
      pathRefs.current.forEach((el) => {
        if (!el) return;
        el.style.strokeDasharray = `${effectiveTail} ${g.total + effectiveTail}`;
        el.style.strokeDashoffset = `${effectiveTail - dist}`;
      });
    };

    const tick = () => {
      shown += (target - shown) * 0.14;
      if (Math.abs(target - shown) < 0.0003) shown = target;
      draw(shown);
      raf = shown !== target ? requestAnimationFrame(tick) : 0;
    };

    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      target = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    renderRef.current = () => draw(shown);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [reduce, tail]);

  // Sync memoized geometry to ref after DOM refs mount and redraw immediately
  useEffect(() => {
    geo.current = pathData;
    if (pathData) {
      renderRef.current();
    }
  }, [pathData]);

  if (reduce) return null;

  const ribbons = pathData?.ribbons ?? [];
  const planeSize = pathData?.isMobile ? 40 : 56;
  const planeOffset = -planeSize / 2;
  const ribbonOpacity = pathData?.isMobile ? 0.78 : 0.95;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-40 overflow-hidden"
    >
      <style>{`
        @keyframes pf-wiggle {
          0%, 100% { transform: rotate(-8deg) translateY(-2px); }
          50%      { transform: rotate(8deg)  translateY(2px); }
        }
        .pf-wiggle { animation: pf-wiggle 1.4s ease-in-out infinite; }
      `}</style>

      {pathData && (
        <>
          <svg
            width={size.W}
            height={size.H}
            className="absolute left-0 top-0"
            style={{ overflow: "visible" }}
          >
            {ribbons.map((d, i) => (
              <path
                key={i}
                ref={(el) => (pathRefs.current[i] = el)}
                d={d}
                fill="none"
                stroke={RIBBONS[i].color}
                strokeWidth={pathData.ribbonWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={ribbonOpacity}
              />
            ))}
          </svg>

          {/* The plane: outer element follows the path, inner element wiggles */}
          <div ref={planeRef} className="absolute left-0 top-0 will-change-transform" style={{ width: 0, height: 0 }}>
            <div className="pf-wiggle absolute" style={{ left: planeOffset, top: planeOffset, width: planeSize, height: planeSize }}>
              <svg
                viewBox="0 0 64 64"
                width={planeSize}
                height={planeSize}
                style={{ filter: "drop-shadow(0 6px 10px rgba(10,42,114,0.4))" }}
              >
                <path d="M62 32 L6 10 L26 32 Z" fill="#ffffff" />
                <path d="M62 32 L26 32 L6 54 Z" fill="#cfe2fb" />
                <path d="M26 32 L12 46 L32 40 Z" fill="#a9c8f5" />
                <path d="M26 32 L62 32" stroke="#9db9e6" strokeWidth="1" />
              </svg>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
