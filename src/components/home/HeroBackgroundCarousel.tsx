"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export interface HeroSlide {
  src: string;
  alt: string;
  objectPosition: string;
}

export const HERO_SLIDES: readonly HeroSlide[] = [
  {
    src: "/images/hero-slide-1.jpeg",
    alt: "Mecánico ajustando los frenos de una bicicleta azul en el taller",
    objectPosition: "object-center",
  },
  {
    src: "/images/hero-slide-2.jpg",
    alt: "Niño con casco saltando en bicicleta sobre una rampa en el skatepark",
    objectPosition: "object-[center_35%]",
  },
  {
    src: "/images/hero-slide-3.jpg",
    alt: "Mecánico regulando la transmisión trasera de una bicicleta de ruta",
    objectPosition: "object-[center_30%]",
  },
  {
    src: "/images/hero-slide-4.jpeg",
    alt: "Dos ciclistas subiendo una ruta costera de montaña al atardecer",
    objectPosition: "object-[center_60%]",
  },
];

export const SLIDE_INTERVAL_MS = 5000;
export const CAROUSEL_ID = "hero-bg-carousel";
export const STORAGE_KEY = "icibici-hero-start-slide";

declare global {
  interface Window {
    __ICIBICI_HERO_IDX__?: number;
  }
}

const HERO_INIT_SCRIPT = `(function(){try{var count=${HERO_SLIDES.length};var prev=null;try{prev=window.sessionStorage.getItem("${STORAGE_KEY}");}catch(e){}var prevIdx=prev!==null?parseInt(prev,10):-1;var candidates=[];for(var i=0;i<count;i++){if(i!==prevIdx)candidates.push(i);}if(candidates.length===0){for(var j=0;j<count;j++)candidates.push(j);}var idx=candidates[Math.floor(Math.random()*candidates.length)];try{window.sessionStorage.setItem("${STORAGE_KEY}",String(idx));}catch(e){}window.__ICIBICI_HERO_IDX__=idx;var root=document.getElementById("${CAROUSEL_ID}");if(!root)return;var slides=root.querySelectorAll("[data-hero-slide]");for(var k=0;k<slides.length;k++){var active=k===idx;slides[k].style.opacity=active?"1":"0";slides[k].style.zIndex=active?"2":"0";slides[k].setAttribute("aria-hidden",active?"false":"true");}}catch(e){}})();`;

function pickRandomSlideIndex(): number {
  const count = HERO_SLIDES.length;
  let prevIdx = -1;
  try {
    const prev = window.sessionStorage.getItem(STORAGE_KEY);
    if (prev !== null) {
      const parsed = Number.parseInt(prev, 10);
      if (Number.isInteger(parsed)) {
        prevIdx = parsed;
      }
    }
  } catch {
    // Ignore sessionStorage errors (e.g. restricted browsing contexts)
  }

  const candidates: number[] = [];
  for (let i = 0; i < count; i += 1) {
    if (i !== prevIdx) {
      candidates.push(i);
    }
  }
  const pool =
    candidates.length > 0 ? candidates : Array.from({ length: count }, (_, i) => i);
  const idx = pool[Math.floor(Math.random() * pool.length)];

  try {
    window.sessionStorage.setItem(STORAGE_KEY, String(idx));
  } catch {
    // Ignore sessionStorage errors
  }

  return idx;
}

function getInitialSlideIndex(): number {
  if (typeof window === "undefined") {
    return 0;
  }

  const preselected = window.__ICIBICI_HERO_IDX__;
  if (
    typeof preselected === "number" &&
    Number.isInteger(preselected) &&
    preselected >= 0 &&
    preselected < HERO_SLIDES.length
  ) {
    return preselected;
  }

  return pickRandomSlideIndex();
}

export function HeroBackgroundCarousel() {
  const [slideState, setSlideState] = React.useState<{
    active: number;
    previous: number | null;
  }>(() => ({
    active: getInitialSlideIndex(),
    previous: null,
  }));

  React.useEffect(() => {
    window.__ICIBICI_HERO_IDX__ = undefined;

    const timer = window.setInterval(() => {
      setSlideState((prev) => ({
        active: (prev.active + 1) % HERO_SLIDES.length,
        previous: prev.active,
      }));
    }, SLIDE_INTERVAL_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  return (
    <>
      <div id={CAROUSEL_ID} className="relative h-full w-full">
        {HERO_SLIDES.map((slide, index) => {
          const isActive = index === slideState.active;
          const isPrevious = index === slideState.previous;

          return (
            <div
              key={slide.src}
              data-hero-slide={index}
              aria-hidden={!isActive}
              style={{
                opacity: isActive || isPrevious ? 1 : 0,
                zIndex: isActive ? 2 : isPrevious ? 1 : 0,
              }}
              className={cn(
                "absolute inset-0",
                isActive &&
                  slideState.previous !== null &&
                  "transition-opacity duration-1000 ease-in-out motion-reduce:duration-200"
              )}
            >
              <Image
                unoptimized
                src={slide.src}
                alt={slide.alt}
                fill
                loading="eager"
                sizes="100vw"
                className={cn("object-cover", slide.objectPosition)}
              />
            </div>
          );
        })}
      </div>
      <script
        type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: HERO_INIT_SCRIPT }}
      />
    </>
  );
}
