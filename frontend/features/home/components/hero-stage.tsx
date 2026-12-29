"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Image from "next/image";

type StageDevice = {
  src: string;
  width: number;
  height: number;
  /** Rendered height of the product in pixels at full size. */
  size: number;
  /** Position of the device's centre, as a percentage of the stage width. */
  x: number;
  /** Distance from the bottom of the stage, in pixels. */
  y: number;
  /** Layer order. */
  zIndex: number;
  /** Entrance fade delay in milliseconds. */
  land: number;
};

const DEVICES: readonly StageDevice[] = [
  {
    src: "/images/home/ocpp-80a.webp",
    width: 626,
    height: 652,
    size: 118,
    x: 20,
    y: 122,
    zIndex: 10,
    land: 140,
  },
  {
    src: "/images/home/ach-h70.webp",
    width: 565,
    height: 720,
    size: 128,
    x: 78,
    y: 112,
    zIndex: 8,
    land: 240,
  },
  {
    src: "/images/home/pos-1528.webp",
    width: 653,
    height: 677,
    size: 190,
    x: 48,
    y: 52,
    zIndex: 20,
    land: 80,
  },
  {
    src: "/images/home/ach-k87.webp",
    width: 720,
    height: 369,
    size: 84,
    x: 34,
    y: 10,
    zIndex: 24,
    land: 190,
  },
  {
    src: "/images/home/ach-m90.webp",
    width: 446,
    height: 720,
    size: 88,
    x: 72,
    y: 8,
    zIndex: 26,
    land: 220,
  },
];

/**
 * Clean flat product showcase used only when the API returns no hero slides.
 * Plays a gentle fade-in once per visit and stays still afterwards.
 */
export function HeroStage() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hero = ref.current?.closest("section");
    const root = document.documentElement;
    if (
      !hero ||
      typeof hero.getAnimations !== "function" ||
      root.hasAttribute("data-hero-entered")
    ) {
      return;
    }
    const entrance = hero.getAnimations({ subtree: true });
    void Promise.allSettled(
      entrance.map((animation) => animation.finished),
    ).then(() => root.setAttribute("data-hero-entered", ""));
  }, []);

  return (
    <div ref={ref} className="hero-stage" aria-hidden="true">
      <div className="hero-stage-floor" />
      <div className="hero-stage-world">
        {DEVICES.map((device) => (
          <div
            key={device.src}
            className="hero-stand"
            style={
              {
                left: `${device.x}%`,
                bottom: `calc(${device.y}px * var(--stage-scale))`,
                transform: "translateX(-50%)",
                zIndex: device.zIndex,
                "--land-delay": `${device.land}ms`,
              } as CSSProperties
            }
          >
            <div
              className="hero-device"
              style={{
                height: `calc(${device.size}px * var(--stage-scale))`,
              }}
            >
              <Image
                src={device.src}
                alt=""
                width={device.width}
                height={device.height}
                preload={device.zIndex >= 20}
                sizes="220px"
                className="h-full w-auto object-contain"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
