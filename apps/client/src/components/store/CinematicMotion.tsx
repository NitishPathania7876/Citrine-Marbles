import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { motion, useMotionTemplate, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowLeftRight, Sparkles } from "lucide-react";

/**
 * Gold hairline curtain reveal that runs once on initial client mount.
 * Non-blocking for SSR/crawlers because the default hidden-safe state never obscures
 * server-rendered content before mount and clears cleanly in ~1s.
 */
export function HairlinePreloader() {
  const [phase, setPhase] = useState<"idle" | "revealing" | "done">("idle");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("done");
      return;
    }
    setPhase("revealing");
    const timer = window.setTimeout(() => setPhase("done"), 1150);
    return () => window.clearTimeout(timer);
  }, []);

  if (phase !== "revealing") return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[80] overflow-hidden"
    >
      <motion.div
        initial={{ scaleY: 1 }}
        animate={{ scaleY: 0 }}
        transition={{ duration: 0.9, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformOrigin: "top center" }}
        className="absolute inset-0 flex items-center justify-center bg-[#121212]"
      >
        <motion.div
          initial={{ opacity: 1, y: 0 }}
          animate={{ opacity: 0, y: -14 }}
          transition={{ duration: 0.4, delay: 0.12 }}
          className="text-center"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-[#C8A45D]">
            Citrine Marbles · Udaipur
          </p>
        </motion.div>
      </motion.div>
      <motion.div
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: 1, opacity: 0 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        style={{ transformOrigin: "left center" }}
        className="absolute left-0 right-0 top-1/2 h-px bg-gradient-to-r from-transparent via-[#C8A45D] to-transparent"
      />
    </div>
  );
}

/**
 * Desktop-only interactive pill cursor (`Explore`, `View`, `Drag`) when hovering
 * elements annotated with `data-cursor="..."`. Zero window access during SSR.
 */
export function CustomLuxuryCursor() {
  const [label, setLabel] = useState<string>("");
  const [enabled, setEnabled] = useState(false);
  const pillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reduced) return;

    setEnabled(true);
    let targetX = -120;
    let targetY = -120;
    let currentX = -120;
    let currentY = -120;
    let frame = 0;

    const tick = () => {
      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;
      if (pillRef.current) {
        pillRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
      }
      frame = window.requestAnimationFrame(tick);
    };

    const onMove = (event: globalThis.MouseEvent) => {
      targetX = event.clientX;
      targetY = event.clientY;
      const target = event.target as HTMLElement | null;
      const cursorHost = target?.closest?.("[data-cursor]") as HTMLElement | null;
      const nextLabel = cursorHost?.getAttribute("data-cursor") || "";
      setLabel((prev) => (prev === nextLabel ? prev : nextLabel));
    };

    const onLeave = () => setLabel("");

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    frame = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div
      ref={pillRef}
      aria-hidden="true"
      className={`pointer-events-none fixed left-0 top-0 z-[75] hidden items-center gap-1.5 rounded-full border border-[#C8A45D] bg-[#121212]/90 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C8A45D] shadow-xl backdrop-blur-md transition-opacity duration-200 lg:flex ${
        label ? "opacity-100 scale-100" : "opacity-0 scale-75"
      }`}
    >
      <Sparkles className="h-3 w-3" />
      <span>{label || "View"}</span>
    </div>
  );
}

const MARQUEE_ITEMS = [
  "ITALIAN STATUARIO",
  "BOOKMATCH SLABS",
  "EXOTIC ONYX",
  "CUSTOM CNC INLAY",
  "ARCHITECTURAL GRADE",
  "MAKRANA HERITAGE",
  "UDAIPUR CRAFTSMANSHIP"
];

export function InfiniteStoneMarquee() {
  return (
    <div
      className="luxury-marquee-bar overflow-hidden border-y border-[#C8A45D]/30 bg-[#121212] py-3.5 text-[#F8F6F2]"
      aria-label="Signature stone capabilities"
    >
      <div className="luxury-marquee-track">
        {[0, 1].map((dup) => (
          <div key={dup} className="flex shrink-0 items-center gap-8 pr-8" aria-hidden={dup === 1}>
            {MARQUEE_ITEMS.map((item) => (
              <span
                key={`${dup}-${item}`}
                className="inline-flex items-center gap-8 whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.26em] text-white/85"
              >
                <span>{item}</span>
                <span className="h-1.5 w-1.5 rotate-45 bg-[#C8A45D]" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 60fps Framer-Motion spring-damped 3D perspective tilt + mirror-polish specular glare
 * + diagonal sheen sweep. Uses MotionValues so pointer tracking causes zero React re-renders.
 */
export function TiltMarbleCard({
  children,
  className = "",
  cursorLabel = "View"
}: {
  children: ReactNode;
  className?: string;
  cursorLabel?: string;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  const rawRx = useMotionValue(0);
  const rawRy = useMotionValue(0);
  const rawScale = useMotionValue(1);
  const rawY = useMotionValue(0);
  const rawGlareX = useMotionValue(50);
  const rawGlareY = useMotionValue(50);
  const rawGlareOpacity = useMotionValue(0);

  const springConfig = { stiffness: 220, damping: 20, mass: 0.45 };
  const rotateX = useSpring(rawRx, springConfig);
  const rotateY = useSpring(rawRy, springConfig);
  const scale = useSpring(rawScale, { stiffness: 260, damping: 24 });
  const y = useSpring(rawY, { stiffness: 260, damping: 24 });
  const glareX = useSpring(rawGlareX, { stiffness: 240, damping: 26 });
  const glareY = useSpring(rawGlareY, { stiffness: 240, damping: 26 });
  const glareOpacity = useSpring(rawGlareOpacity, { stiffness: 200, damping: 26 });

  const glareBackground = useMotionTemplate`radial-gradient(420px circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.34), rgba(200, 164, 93, 0.16) 38%, transparent 72%)`;

  const onMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const node = cardRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    rawRy.set((px - 0.5) * 18);
    rawRx.set((0.5 - py) * 18);
    rawScale.set(1.018);
    rawY.set(-6);
    rawGlareX.set(px * 100);
    rawGlareY.set(py * 100);
    rawGlareOpacity.set(1);
  };

  const onMouseLeave = () => {
    rawRx.set(0);
    rawRy.set(0);
    rawScale.set(1);
    rawY.set(0);
    rawGlareOpacity.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      data-cursor={cursorLabel}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      className={`tilt-marble-card ${className}`.trim()}
      style={{
        transformPerspective: 1000,
        rotateX,
        rotateY,
        scale,
        y
      }}
    >
      {children}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background: glareBackground,
          opacity: glareOpacity,
          mixBlendMode: "screen"
        }}
      />
      <div aria-hidden="true" className="luxury-sheen-sweep" />
    </motion.div>
  );
}

/**
 * Spring-damped scroll-driven Bookmatch Unfold showcase:
 * Two symmetrical slabs start hinged slightly inward and smoothly unfold outward from
 * the glowing champagne-gold centerline as the user scrolls, revealing a seamless
 * mirror-matched vein composition.
 */
export function BookmatchUnfoldSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 88%", "center 42%"]
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 95,
    damping: 22,
    mass: 0.55
  });

  const leftX = useTransform(smoothProgress, [0, 1], [18, -56]);
  const rightX = useTransform(smoothProgress, [0, 1], [-18, 56]);
  const leftRotateY = useTransform(smoothProgress, [0, 1], [16, 0]);
  const rightRotateY = useTransform(smoothProgress, [0, 1], [-16, 0]);
  const slabScale = useTransform(smoothProgress, [0, 1], [0.92, 1.02]);
  const seamOpacity = useTransform(smoothProgress, [0.1, 0.85], [0.15, 1]);
  const seamScaleY = useTransform(smoothProgress, [0, 1], [0.45, 1]);
  const coreGlowOpacity = useTransform(smoothProgress, [0.25, 1], [0, 0.9]);
  const badgeY = useTransform(smoothProgress, [0, 1], [16, 0]);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden border-b border-[#C8A45D]/25 bg-[#121212] py-20 text-[#F8F6F2] md:py-28"
    >
      <div className="site-container">
        <div className="flex flex-col justify-between gap-6 border-b border-white/10 pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#C8A45D]">
              Bookmatch Craftsmanship
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-4xl leading-[1.02] text-white md:text-5xl">
              Mirror-matched veining, unfolded from a single block.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-white/65">
            Consecutive slabs sliced from the same Italian Statuario block open smoothly like pages
            of a book as you scroll—forming symmetrical architectural statements across feature walls.
          </p>
        </div>

        <div
          data-cursor="Explore"
          className="relative mt-12 flex min-h-[24rem] items-center justify-center overflow-hidden border border-[#C8A45D]/35 bg-[#171614] px-6 py-12 md:min-h-[32rem] md:px-14"
          style={{ perspective: "1400px" }}
        >
          {/* Ambient Gold Radial Glow Behind Unfolding Slabs */}
          <motion.div
            aria-hidden="true"
            style={{ opacity: coreGlowOpacity }}
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(200,164,93,0.22)_0%,transparent_58%)]"
          />

          {/* Central Glowing Bookmatch Axis */}
          <motion.div
            style={{ opacity: seamOpacity, scaleY: seamScaleY }}
            className="pointer-events-none absolute inset-y-4 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center justify-between"
          >
            <motion.span
              style={{ y: badgeY }}
              className="whitespace-nowrap border border-[#C8A45D]/70 bg-[#121212]/95 px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#C8A45D] shadow-lg"
            >
              Symmetrical Bookmatch Axis
            </motion.span>
            <div className="my-2 w-0.5 flex-1 bg-gradient-to-b from-transparent via-[#C8A45D] to-transparent shadow-[0_0_28px_rgba(200,164,93,0.95)]" />
            <span className="whitespace-nowrap bg-[#121212]/90 px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.24em] text-white/65">
              Zero-Seam Mirror Vein Alignment
            </span>
          </motion.div>

          {/* Two Symmetrical Hinged Marble Slabs */}
          <div className="relative grid w-full max-w-4xl grid-cols-2 gap-1.5 md:gap-3" style={{ transformStyle: "preserve-3d" }}>
            <motion.div
              style={{
                x: leftX,
                rotateY: leftRotateY,
                scale: slabScale,
                transformOrigin: "right center"
              }}
              className="relative aspect-[4/3] overflow-hidden border border-[#C8A45D]/50 bg-[#F4F1EA] shadow-[0_30px_70px_-20px_rgba(0,0,0,0.85)]"
            >
              <BookmatchVeinSvg mirrored={false} />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.34)_0%,transparent_48%)]"
              />
              <span className="absolute bottom-3 left-3 border border-[#C8A45D]/40 bg-[#121212]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C8A45D]">
                Slab A · Primary Cut
              </span>
            </motion.div>

            <motion.div
              style={{
                x: rightX,
                rotateY: rightRotateY,
                scale: slabScale,
                transformOrigin: "left center"
              }}
              className="relative aspect-[4/3] overflow-hidden border border-[#C8A45D]/50 bg-[#F4F1EA] shadow-[0_30px_70px_-20px_rgba(0,0,0,0.85)]"
            >
              <BookmatchVeinSvg mirrored />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(235deg,rgba(255,255,255,0.34)_0%,transparent_48%)]"
              />
              <span className="absolute bottom-3 right-3 border border-[#C8A45D]/40 bg-[#121212]/85 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#C8A45D]">
                Slab B · Mirror Match
              </span>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BookmatchVeinSvg({ mirrored }: { mirrored: boolean }) {
  return (
    <svg
      viewBox="0 0 500 380"
      preserveAspectRatio="none"
      className="h-full w-full"
      style={{
        background: "linear-gradient(135deg, #fbfaf7 0%, #ede9e0 55%, #f8f6f2 100%)",
        transform: mirrored ? "scaleX(-1)" : undefined
      }}
      aria-hidden="true"
    >
      <path
        d="M500 52 C 390 88, 320 140, 210 112 C 125 90, 62 156, 0 184"
        fill="none"
        stroke="rgba(48, 44, 40, 0.42)"
        strokeWidth="3.6"
      />
      <path
        d="M500 132 C 415 162, 330 220, 225 205 C 140 192, 74 260, 0 302"
        fill="none"
        stroke="rgba(200, 164, 93, 0.68)"
        strokeWidth="2.4"
      />
      <path
        d="M500 245 C 400 220, 310 295, 200 278 C 110 264, 52 325, 0 358"
        fill="none"
        stroke="rgba(58, 54, 50, 0.34)"
        strokeWidth="2.6"
      />
      <path
        d="M500 320 C 430 340, 355 310, 260 355"
        fill="none"
        stroke="rgba(200, 164, 93, 0.44)"
        strokeWidth="1.6"
      />
    </svg>
  );
}

/**
 * Interactive draggable split-screen Before/After Room Transformation Slider.
 */
export function BeforeAfterShowcase() {
  const [position, setPosition] = useState(54);
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updateFromClientX = (clientX: number) => {
    const node = stageRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(92, Math.max(8, Math.round(next))));
  };

  return (
    <section className="border-y border-[#C8A45D]/25 bg-[#F8F6F2] py-16 md:py-24">
      <div className="site-container">
        <div className="flex flex-col justify-between gap-6 border-b border-[#C8A45D]/25 pb-8 lg:flex-row lg:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#C8A45D]">
              Spatial Transformation
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-4xl leading-[1.02] text-[#121212] md:text-5xl">
              Witness raw architecture elevated in natural marble.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-[#5E584F]">
            Drag the champagne-gold divider to compare an unfinished bare concrete shell against
            bookmatched Statuario wall cladding and honed marble flooring.
          </p>
        </div>

        <div
          ref={stageRef}
          data-cursor="Drag"
          role="slider"
          tabIndex={0}
          aria-label="Before and after marble room transformation comparison"
          aria-valuemin={8}
          aria-valuemax={92}
          aria-valuenow={position}
          onPointerDown={(event) => {
            draggingRef.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            updateFromClientX(event.clientX);
          }}
          onPointerMove={(event) => {
            if (!draggingRef.current) return;
            updateFromClientX(event.clientX);
          }}
          onPointerUp={() => {
            draggingRef.current = false;
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") setPosition((p) => Math.max(8, p - 4));
            if (event.key === "ArrowRight") setPosition((p) => Math.min(92, p + 4));
          }}
          className="relative mt-10 aspect-[16/10] w-full select-none overflow-hidden border border-[#C8A45D]/40 bg-[#121212] shadow-lg touch-none md:aspect-[21/10]"
        >
          {/* AFTER LAYER (Full Background — Citrine Marbles Luxury Room) */}
          <div className="absolute inset-0">
            <img
              src="/assets/slots/home.hero.jpg"
              alt="Luxury room finished with Citrine Marbles flooring and wall cladding"
              className="h-full w-full object-cover"
              draggable={false}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121212]/65 via-transparent to-[#121212]/25" />
            <span className="absolute bottom-4 right-4 border border-[#C8A45D]/70 bg-[#121212]/85 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C8A45D] backdrop-blur-sm">
              After · Citrine Marbles Cladding &amp; Flooring
            </span>
          </div>

          {/* BEFORE LAYER (Clipped Left — Raw Unfinished Architectural Shell) */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          >
            <div
              className="h-full w-full"
              style={{
                background:
                  "linear-gradient(180deg, #43423f 0%, #585652 58%, #343330 58%, #282725 100%)"
              }}
            >
              <svg
                viewBox="0 0 1200 600"
                preserveAspectRatio="none"
                className="h-full w-full opacity-55"
                aria-hidden="true"
              >
                <line x1="0" y1="348" x2="1200" y2="348" stroke="#1f1e1c" strokeWidth="3" />
                <line x1="300" y1="0" x2="300" y2="348" stroke="#2c2b28" strokeWidth="2" />
                <line x1="600" y1="0" x2="600" y2="348" stroke="#2c2b28" strokeWidth="2" />
                <line x1="900" y1="0" x2="900" y2="348" stroke="#2c2b28" strokeWidth="2" />
                <line x1="600" y1="348" x2="180" y2="600" stroke="#1b1a18" strokeWidth="2" />
                <line x1="600" y1="348" x2="1020" y2="600" stroke="#1b1a18" strokeWidth="2" />
                <rect
                  x="420"
                  y="95"
                  width="360"
                  height="210"
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeDasharray="8 6"
                  strokeWidth="2"
                />
                <text
                  x="600"
                  y="206"
                  textAnchor="middle"
                  fill="rgba(255,255,255,0.38)"
                  fontSize="16"
                  letterSpacing="4"
                >
                  RAW CONCRETE SHELL
                </text>
              </svg>
            </div>
            <span className="absolute bottom-4 left-4 border border-white/25 bg-[#121212]/80 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/85 backdrop-blur-sm">
              Before · Bare Architectural Shell
            </span>
          </div>

          {/* DRAGGABLE GOLD HANDLE */}
          <div
            className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-[#C8A45D] shadow-[0_0_20px_rgba(200,164,93,0.9)]"
            style={{ left: `${position}%` }}
          >
            <div className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#C8A45D] bg-[#121212] text-[#C8A45D] shadow-xl">
              <ArrowLeftRight className="h-4 w-4" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
