"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import type { Theme } from "@/lib/theme/theme-script";
import { useTheme } from "@/lib/theme/use-theme";

import {
  EFFECTS_STORAGE_KEY,
  getPreferenceAfterToggle,
  getStarCount,
  shouldAnimate,
  type EffectsPreference,
} from "../cosmic-backdrop-settings";

type Star = {
  x: number;
  y: number;
  depth: number;
  radius: number;
  fill: string;
  vx: number;
  vy: number;
  baseAlpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  offsetX: number;
  offsetY: number;
};

const MAX_DPR = 2;
const RESIZE_DEBOUNCE_MS = 150;
const REPEL_RADIUS = 140;
const CONSTELLATION_RADIUS = 155;
const MAX_PUSH = 24;
const GLOW_RADIUS = 280;
const MAX_DELTA_SECONDS = 0.05;
const STAR_SEED = 20261225;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

type BackdropPalette = {
  starColors: readonly [string, string, string];
  lineColor: string;
  alphaMin: number;
  alphaRange: number;
  glowInner: string;
  glowMid: string;
  glowOuter: string;
};

// Each star keeps one of these and its opacity goes through globalAlpha, so no colour text is built per frame.
const BACKDROP_PALETTES: Record<Theme, BackdropPalette> = {
  dark: {
    starColors: [
      "rgb(255, 245, 238)", // #fff5ee warm white
      "rgb(255, 179, 107)", // #ffb36b orange
      "rgb(255, 77, 94)", // #ff4d5e red
    ],
    lineColor: "rgb(255, 179, 107)",
    alphaMin: 0.35,
    alphaRange: 0.55,
    glowInner: "rgba(215, 0, 24, 0.18)",
    glowMid: "rgba(234, 88, 12, 0.09)",
    glowOuter: "rgba(234, 88, 12, 0)",
  },
  light: {
    starColors: [
      "rgb(37, 99, 160)", // sea blue
      "rgb(56, 145, 205)", // light blue
      "rgb(215, 0, 24)", // ACHOEN red
    ],
    lineColor: "rgb(37, 99, 160)",
    alphaMin: 0.25,
    alphaRange: 0.35,
    glowInner: "rgba(56, 145, 205, 0.16)",
    glowMid: "rgba(215, 0, 24, 0.06)",
    glowOuter: "rgba(215, 0, 24, 0)",
  },
};

const preferenceListeners = new Set<() => void>();
// After localStorage refuses a write (full or blocked), the choice lives here, so the button still works.
let memoryPreference: EffectsPreference | null = null;
let isStorageRefused = false;

function subscribeNoop(): () => void {
  return () => {};
}

function getClientMounted(): boolean {
  return true;
}

function getServerMounted(): boolean {
  return false;
}

function readSavedPreference(): string | null {
  if (isStorageRefused) return memoryPreference;
  try {
    return window.localStorage.getItem(EFFECTS_STORAGE_KEY);
  } catch {
    return memoryPreference;
  }
}

function writeSavedPreference(value: EffectsPreference | null): void {
  memoryPreference = value;
  try {
    if (value === null) {
      window.localStorage.removeItem(EFFECTS_STORAGE_KEY);
    } else {
      window.localStorage.setItem(EFFECTS_STORAGE_KEY, value);
    }
    isStorageRefused = false;
  } catch {
    isStorageRefused = true;
  }
  for (const listener of preferenceListeners) {
    listener();
  }
}

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia(REDUCED_MOTION_QUERY).matches
  );
}

function getClientAnimated(): boolean {
  return shouldAnimate(readSavedPreference(), prefersReducedMotion());
}

function getServerAnimated(): boolean {
  return false;
}

function subscribeAnimated(listener: () => void): () => void {
  preferenceListeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== EFFECTS_STORAGE_KEY) return;
    isStorageRefused = false;
    memoryPreference =
      event.newValue === "on" || event.newValue === "off"
        ? event.newValue
        : null;
    listener();
  };

  window.addEventListener("storage", handleStorage);

  const mediaQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia(REDUCED_MOTION_QUERY)
      : null;

  const handleMediaChange = () => {
    listener();
  };

  mediaQuery?.addEventListener("change", handleMediaChange);

  return () => {
    preferenceListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
    mediaQuery?.removeEventListener("change", handleMediaChange);
  };
}

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function createStars(
  width: number,
  height: number,
  palette: BackdropPalette,
): Star[] {
  const count = getStarCount(width, height);
  const nextRandom = createSeededRandom(STAR_SEED);
  const stars: Star[] = [];

  for (let index = 0; index < count; index += 1) {
    const depthNorm = nextRandom();
    const depth = 0.3 + depthNorm * 0.7;
    const radius = 0.5 + depthNorm * 1.3;
    const colorRoll = nextRandom();
    const fill =
      colorRoll < 0.62
        ? palette.starColors[0]
        : colorRoll < 0.85
          ? palette.starColors[1]
          : palette.starColors[2];

    const angle = nextRandom() * Math.PI * 2;
    const speed = (3 + nextRandom() * 8) * depth;

    stars.push({
      x: nextRandom() * width,
      y: nextRandom() * height,
      depth,
      radius,
      fill,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      baseAlpha: palette.alphaMin + depthNorm * palette.alphaRange,
      twinkleSpeed: 0.7 + nextRandom() * 1.4,
      twinklePhase: nextRandom() * Math.PI * 2,
      offsetX: 0,
      offsetY: 0,
    });
  }

  return stars;
}

export function CosmicBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const theme = useTheme();
  const isMounted = useSyncExternalStore(
    subscribeNoop,
    getClientMounted,
    getServerMounted,
  );
  const isAnimated = useSyncExternalStore(
    subscribeAnimated,
    getClientAnimated,
    getServerAnimated,
  );

  useEffect(() => {
    if (!isMounted || theme === null) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const canvasEl: HTMLCanvasElement = canvas;
    const ctx: CanvasRenderingContext2D = context;
    const palette = BACKDROP_PALETTES[theme];

    let width = window.innerWidth;
    let height = window.innerHeight;
    let stars = createStars(width, height, palette);
    let rafId: number | null = null;
    let resizeTimerId: number | null = null;
    let lastTimestamp = performance.now();
    let elapsedSeconds = 0;

    let pointerX = 0;
    let pointerY = 0;
    let glowX = 0;
    let glowY = 0;
    let hasPointerPosition = false;
    let pointerActive = false;
    let pointerFade = 0;

    function sizeCanvas(): void {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      canvasEl.width = Math.round(width * dpr);
      canvasEl.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = createStars(width, height, palette);
    }

    function drawStaticFrame(): void {
      ctx.clearRect(0, 0, width, height);
      for (const star of stars) {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.globalAlpha = star.baseAlpha;
        ctx.fillStyle = star.fill;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function drawAnimatedFrame(dt: number): void {
      elapsedSeconds += dt;
      ctx.clearRect(0, 0, width, height);

      const targetFade = pointerActive ? 1 : 0;
      const fadeStep = 1 - Math.exp(-dt * 7);
      pointerFade += (targetFade - pointerFade) * fadeStep;
      if (pointerFade < 0.004 && !pointerActive) {
        pointerFade = 0;
      }

      if (hasPointerPosition) {
        const glowLerp = 1 - Math.exp(-dt * 6);
        glowX += (pointerX - glowX) * glowLerp;
        glowY += (pointerY - glowY) * glowLerp;
      }

      if (pointerFade > 0.004 && hasPointerPosition) {
        const glow = ctx.createRadialGradient(
          glowX,
          glowY,
          0,
          glowX,
          glowY,
          GLOW_RADIUS,
        );
        glow.addColorStop(0, palette.glowInner);
        glow.addColorStop(0.45, palette.glowMid);
        glow.addColorStop(1, palette.glowOuter);
        ctx.globalAlpha = pointerFade;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(glowX, glowY, GLOW_RADIUS, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      const margin = 12;
      const pushEase = 1 - Math.exp(-dt * 7);
      ctx.strokeStyle = palette.lineColor;
      ctx.lineWidth = 0.75;

      for (const star of stars) {
        star.x += star.vx * dt;
        star.y += star.vy * dt;

        if (star.x < -margin) star.x = width + margin;
        else if (star.x > width + margin) star.x = -margin;
        if (star.y < -margin) star.y = height + margin;
        else if (star.y > height + margin) star.y = -margin;

        let targetOffsetX = 0;
        let targetOffsetY = 0;

        if (pointerActive && hasPointerPosition) {
          const dx = star.x - pointerX;
          const dy = star.y - pointerY;
          const distSq = dx * dx + dy * dy;
          if (distSq > 0.01 && distSq < REPEL_RADIUS * REPEL_RADIUS) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / REPEL_RADIUS;
            const push = falloff * falloff * MAX_PUSH * star.depth;
            targetOffsetX = (dx / dist) * push;
            targetOffsetY = (dy / dist) * push;
          }
        }

        star.offsetX += (targetOffsetX - star.offsetX) * pushEase;
        star.offsetY += (targetOffsetY - star.offsetY) * pushEase;

        const drawX = star.x + star.offsetX;
        const drawY = star.y + star.offsetY;

        if (pointerFade > 0.004 && hasPointerPosition) {
          const lineDx = drawX - pointerX;
          const lineDy = drawY - pointerY;
          const lineDistSq = lineDx * lineDx + lineDy * lineDy;
          if (lineDistSq < CONSTELLATION_RADIUS * CONSTELLATION_RADIUS) {
            const lineDist = Math.sqrt(lineDistSq);
            const lineAlpha =
              (1 - lineDist / CONSTELLATION_RADIUS) * 0.28 * pointerFade;
            ctx.beginPath();
            ctx.moveTo(pointerX, pointerY);
            ctx.lineTo(drawX, drawY);
            ctx.globalAlpha = lineAlpha;
            ctx.stroke();
          }
        }

        const twinkle =
          0.72 +
          0.28 *
            Math.sin(elapsedSeconds * star.twinkleSpeed + star.twinklePhase);

        ctx.beginPath();
        ctx.arc(drawX, drawY, star.radius, 0, Math.PI * 2);
        ctx.globalAlpha = Math.min(1, star.baseAlpha * twinkle);
        ctx.fillStyle = star.fill;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function stopLoop(): void {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function step(now: number): void {
      const dt = Math.min(
        Math.max((now - lastTimestamp) / 1000, 0),
        MAX_DELTA_SECONDS,
      );
      lastTimestamp = now;
      drawAnimatedFrame(dt);
      rafId = window.requestAnimationFrame(step);
    }

    function startLoop(): void {
      if (rafId !== null || document.hidden) return;
      lastTimestamp = performance.now();
      rafId = window.requestAnimationFrame(step);
    }

    function handleResize(): void {
      if (resizeTimerId !== null) {
        window.clearTimeout(resizeTimerId);
      }
      resizeTimerId = window.setTimeout(() => {
        resizeTimerId = null;
        sizeCanvas();
        if (!isAnimated || document.hidden) {
          drawStaticFrame();
        }
      }, RESIZE_DEBOUNCE_MS);
    }

    function handlePointerMove(event: PointerEvent): void {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!hasPointerPosition) {
        glowX = pointerX;
        glowY = pointerY;
        hasPointerPosition = true;
      }
      pointerActive = true;
    }

    function handlePointerLeave(): void {
      pointerActive = false;
    }

    function handleVisibilityChange(): void {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    }

    sizeCanvas();
    drawStaticFrame();

    if (isAnimated) {
      window.addEventListener("pointermove", handlePointerMove, {
        passive: true,
      });
      document.documentElement.addEventListener(
        "pointerleave",
        handlePointerLeave,
      );
      window.addEventListener("blur", handlePointerLeave);
      document.addEventListener("visibilitychange", handleVisibilityChange);
      startLoop();
    }

    window.addEventListener("resize", handleResize);

    return () => {
      stopLoop();
      if (resizeTimerId !== null) {
        window.clearTimeout(resizeTimerId);
      }
      window.removeEventListener("resize", handleResize);
      if (isAnimated) {
        window.removeEventListener("pointermove", handlePointerMove);
        document.documentElement.removeEventListener(
          "pointerleave",
          handlePointerLeave,
        );
        window.removeEventListener("blur", handlePointerLeave);
        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange,
        );
      }
    };
  }, [isMounted, isAnimated, theme]);

  function handleToggle(): void {
    writeSavedPreference(
      getPreferenceAfterToggle(isAnimated, prefersReducedMotion()),
    );
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />
      {/* The label names the action, so the button carries no aria-pressed, which would contradict it. */}
      {isMounted && (
        <button
          type="button"
          onClick={handleToggle}
          className="fixed right-4 bottom-4 z-20 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-neutral-300 bg-white/85 px-3.5 py-2 text-xs font-medium text-neutral-800 shadow-lg shadow-black/10 backdrop-blur-md transition-colors hover:border-neutral-400 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d70018] motion-reduce:transition-none sm:min-h-9 dark:border-white/20 dark:bg-neutral-950/80 dark:text-neutral-100 dark:shadow-black/40 dark:hover:border-white/35 dark:hover:bg-neutral-900/90 dark:focus-visible:outline-[#ffb36b]"
        >
          <span
            aria-hidden="true"
            className={
              isAnimated
                ? "size-2 rounded-full bg-[#d70018] dark:bg-[#ff4d5e]"
                : "size-2 rounded-full bg-neutral-400 dark:bg-neutral-500"
            }
          />
          {isAnimated ? "Tắt hiệu ứng nền" : "Bật hiệu ứng nền"}
        </button>
      )}
    </>
  );
}
