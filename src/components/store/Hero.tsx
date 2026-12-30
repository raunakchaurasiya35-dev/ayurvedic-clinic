"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight, Pause, Play } from "lucide-react";
import Pic from "@/components/Pic";
import type { Banner } from "@/lib/types";

export default function Hero({ slides }: { slides: Banner[] }) {
  const [i, setI] = useState(0);
  const [moving, setMoving] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [hold, setHold] = useState(false);
  const x0 = useRef<number | null>(null);
  const n = slides.length;
  const orderedSlides = [...slides.slice(i), ...slides.slice(0, i)];
  useEffect(() => {
    if (!playing || hold || n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      if (!document.hidden) setMoving(true);
    }, 5000);
    return () => clearInterval(t);
  }, [playing, hold, n, i]);
  if (!n) return null;
  return (
    <section
      aria-roledescription="carousel" aria-label="Featured"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHold(true)} onPointerLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}
      onTouchStart={(e) => { x0.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - (x0.current ?? 0); if (d < -50) setMoving(true); }}
      className="relative"
    >
      <div className="overflow-hidden">
        <div
          className={`flex ${moving ? "transition-transform duration-700 ease-in-out" : ""}`}
          style={{ width: `${n * 100}%`, transform: `translateX(-${moving ? 100 / n : 0}%)` }}
          onTransitionEnd={(e) => {
            if (e.target !== e.currentTarget || !moving || n < 2) return;
            setI((v) => (v + 1) % n);
            setMoving(false);
          }}
        >
        {orderedSlides.map((s, k) => {
          const slideIndex = (i + k) % n;
          const active = k === 0;
          return (
            <div key={s.id} role="group" aria-roledescription="slide" aria-label={`${slideIndex + 1} of ${n}`} inert={!active} className="relative flex shrink-0 flex-col overflow-hidden md:block md:min-h-[27rem] lg:min-h-[32rem]" style={{ width: `${100 / n}%`, background: s.background }}>
              <Pic src={s.mobileImage || s.image} alt={s.alt} width={900} height={900} sizes="100vw" priority={slideIndex === 0} loading={slideIndex === 0 ? undefined : "lazy"} className="aspect-square w-full object-cover md:hidden" />
              <Pic src={s.image} alt={s.alt} fill sizes="100vw" priority={slideIndex === 0} loading={slideIndex === 0 ? undefined : "lazy"} className="hidden object-cover object-right md:block" />
              <div aria-hidden className="absolute inset-0 hidden md:block" style={{ background: `linear-gradient(90deg, ${s.background} 0%, ${s.background}f2 26%, ${s.background}00 58%)` }} />
              <div className="wrap relative flex-1 pb-14 pt-6 md:flex md:min-h-[27rem] md:items-center md:py-12 lg:min-h-[32rem]">
                <div className={`md:max-w-[25rem] lg:max-w-[31rem] ${s.textTone === "light" ? "text-white" : ""}`}>
                  {s.eyebrow && <p className="mb-2 font-semibold">{s.eyebrow}</p>}
                  <h2 className="text-[clamp(1.9rem,4.6vw,3.6rem)] font-bold leading-[1.02]">{s.title}</h2>
                  {s.text && <p className="mt-3 text-lg md:mt-4">{s.text}</p>}
                  {s.ctaLabel && <Link href={s.ctaHref} className="btn btn-main mt-5 md:mt-7">{s.ctaLabel}</Link>}
                </div>
              </div>
            </div>
          );
        })}
        </div>
      </div>
      {n > 1 && (
        <div className="absolute inset-x-0 bottom-3 md:bottom-5">
          <div className="wrap flex items-center gap-1">
            {slides.map((s, k) => <button key={s.id} type="button" onClick={() => { setI(k); setMoving(false); }} aria-label={`Slide ${k + 1}`} aria-current={k === i} className="grid size-7 place-items-center"><span className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-maroon" : "w-2 bg-ink/45"}`} /></button>)}
            <button type="button" onClick={() => setMoving(true)} aria-label="Next slide" className="grid size-9 place-items-center rounded-full bg-white/85 text-ink"><ChevronRight size={18} /></button>
            <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause slides" : "Play slides"} className="ml-1 grid size-9 place-items-center rounded-full bg-white/85 text-ink">{playing ? <Pause size={15} /> : <Play size={15} />}</button>
          </div>
        </div>
      )}
    </section>
  );
}
