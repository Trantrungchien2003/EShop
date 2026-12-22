"use client";

import { useRef, type PointerEvent } from "react";
import Image from "next/image";

type StageDevice = {
  src: string;
  width: number;
  height: number;
  /** Rendered height of the machine in pixels at full size. */
  size: number;
  /** Pedestal width in pixels at full size. */
  pedestal: number;
  /** Position of the pedestal's centre, as a percentage of the stage width. */
  x: number;
  /** Distance of the pedestal top from the stage floor, in pixels. */
  y: number;
  /** How far the machine stands toward the viewer. */
  depth: number;
  delay: string;
};

const DEVICES: readonly StageDevice[] = [
  {
    src: "/images/home/ocpp-80a.webp",
    width: 626,
    height: 652,
    size: 120,
    pedestal: 140,
    x: 20,
    y: 196,
    depth: -60,
    delay: "-1.2s",
  },
  {
    src: "/images/home/ecd-410g.webp",
    width: 720,
    height: 691,
    size: 104,
    pedestal: 150,
    x: 74,
    y: 190,
    depth: -80,
    delay: "-3.4s",
  },
  {
    src: "/images/home/pos-1528.webp",
    width: 653,
    height: 677,
    size: 206,
    pedestal: 214,
    x: 45,
    y: 40,
    depth: 40,
    delay: "0s",
  },
  {
    src: "/images/home/ocbs-w289.webp",
    width: 333,
    height: 720,
    size: 146,
    pedestal: 100,
    x: 82,
    y: 34,
    depth: 90,
    delay: "-2.1s",
  },
];

function canMove(): boolean {
  return (
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Machines standing on lit pedestals; the stage turns a little toward the pointer. */
export function HeroStage() {
  const ref = useRef<HTMLDivElement>(null);

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    const element = ref.current;
    if (!element || event.pointerType !== "mouse" || !canMove()) return;
    const box = element.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    element.style.setProperty("--stage-ry", `${(x * 10).toFixed(2)}deg`);
    element.style.setProperty("--stage-rx", `${(-y * 5).toFixed(2)}deg`);
  }

  function handleLeave() {
    ref.current?.style.setProperty("--stage-ry", "0deg");
    ref.current?.style.setProperty("--stage-rx", "0deg");
  }

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className="hero-stage"
      aria-hidden="true"
    >
      <div className="hero-stage-floor" />
      <div className="hero-stage-world">
        {DEVICES.map((device) => (
          <div
            key={device.src}
            className="hero-stand"
            style={{
              left: `${device.x}%`,
              bottom: `calc(${device.y}px * var(--stage-scale))`,
              width: `calc(${device.pedestal}px * var(--stage-scale))`,
              transform: `translateX(-50%) translateZ(${device.depth}px)`,
              zIndex: device.depth + 100,
            }}
          >
            <div
              className="hero-device"
              style={{
                height: `calc(${device.size}px * var(--stage-scale))`,
                animationDelay: device.delay,
              }}
            >
              <Image
                src={device.src}
                alt=""
                width={device.width}
                height={device.height}
                preload={device.depth > 0}
                sizes="220px"
                className="h-full w-auto object-contain"
              />
            </div>
            <div className="hero-pedestal">
              <span className="hero-pedestal-bottom" />
              <span className="hero-pedestal-side" />
              <span className="hero-pedestal-top" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
