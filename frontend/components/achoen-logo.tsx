import { cn } from "cn";

type AchoenLogoProps = {
  /** Auto-plays the entrance animation once on load (<= 5s, WCAG 2.2.2). */
  autoPlay?: boolean;
  className?: string;
};

/**
 * ACHOEN brand emblem: autumn maple leaf canopy above bold ACHOEN typography,
 * with a curled black cat (amber eyes) resting on maple leaves below.
 * Pure CSS transform/opacity motion: auto-plays once for ~4.8s then settles;
 * replays on parent `.achoen-logo-trigger` hover or focus-visible; static under
 * `prefers-reduced-motion: reduce`.
 */
export function AchoenLogo({ autoPlay = true, className }: AchoenLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 168 58"
      className={cn("achoen-logo block shrink-0", className)}
      aria-hidden="true"
      focusable="false"
    >
      {/* Crisp white badge for high contrast on both solid red header and dark footer */}
      <rect
        x="1"
        y="1"
        width="166"
        height="56"
        rx="12"
        fill="#ffffff"
        stroke="#f4c7b8"
        strokeWidth="1.2"
      />

      {/* Top autumn canopy: subtle curved branch + maple leaves (red-orange, rust, amber) */}
      <g className="achoen-canopy">
        <path
          d="M28 13.5Q84 4.5 140 13.5"
          fill="none"
          stroke="#9a3412"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.7"
        />
        {/* Far-left amber maple leaf */}
        <path
          d="M26 11.5l2.5-3.2 1.2 1.8 3.2-1.8-.8 3.1 2.4 1.3-3.1.9.3 2.1-2.5-1.4-2.1 1.6.1-2.4-2.6-.7z"
          fill="#f59e0b"
        />
        {/* Mid-left red-orange maple leaf */}
        <path
          d="M44 8.8l2.8-3.4 1.3 2 3.5-1.8-.9 3.3 2.5 1.5-3.3.9.2 2.2-2.7-1.6-2.3 1.7.2-2.6-2.8-.8z"
          fill="#e04819"
        />
        {/* Inner-left rust maple leaf */}
        <path
          d="M65 6.8l2.5-3 1.1 1.8 3.2-1.6-.8 3 2.3 1.3-3 .8.2 2-2.4-1.4-2.1 1.5.2-2.3-2.5-.7z"
          fill="#9a3412"
        />
        {/* Center crown maple leaf */}
        <path
          d="M84 4.2l2 2.5 3.3-1.4-1 3.1 2.7 1.4-3.2 1.1.3 2.2-2.8-1.5-1.3 1.9-1.3-1.9-2.8 1.5.3-2.2-3.2-1.1 2.7-1.4-1-3.1 3.3 1.4z"
          fill="#d9480f"
        />
        {/* Inner-right amber maple leaf */}
        <path
          d="M99 6.8l2.5-3 1.1 1.8 3.2-1.6-.8 3 2.3 1.3-3 .8.2 2-2.4-1.4-2.1 1.5.2-2.3-2.5-.7z"
          fill="#f59e0b"
        />
        {/* Mid-right rust-brown maple leaf */}
        <path
          d="M119 8.8l2.8-3.4 1.3 2 3.5-1.8-.9 3.3 2.5 1.5-3.3.9.2 2.2-2.7-1.6-2.3 1.7.2-2.6-2.8-.8z"
          fill="#b45309"
        />
        {/* Far-right red-orange maple leaf */}
        <path
          d="M137 11.5l2.5-3.2 1.2 1.8 3.2-1.8-.8 3.1 2.4 1.3-3.1.9.3 2.1-2.5-1.4-2.1 1.6.1-2.4-2.6-.7z"
          fill="#e04819"
        />
      </g>

      {/* Bold ACHOEN wordmark */}
      <text
        x="84"
        y="33.5"
        textAnchor="middle"
        fill="#1f1f1f"
        fontSize="20"
        fontWeight="900"
        letterSpacing="1.6"
        style={{
          fontFamily:
            "var(--font-sans), 'Be Vietnam Pro', system-ui, sans-serif",
        }}
      >
        ACHOEN
      </text>

      {/* Autumn maple leaf bed under the black cat */}
      <g className="achoen-leaf-bed">
        <path
          d="M55 51.5c2.2-2.2 5.4-2.5 8.2-1.1-1.9 2.3-4.9 3.4-8.2 3.1z"
          fill="#9a3412"
        />
        <path
          d="M62 52.8c2.8-2.6 6.8-2.6 9.8-.8-2.3 2.4-6 3.3-9.8 2.6z"
          fill="#e04819"
        />
        <path
          d="M95 52c2.8-2.2 6.8-2.2 9.6-.4-2.2 2.3-5.8 3.1-9.6 2.2z"
          fill="#f59e0b"
        />
        <path
          d="M104 51.4c2.4-2 5.6-2 8.2-.4-2 2.1-5 2.9-8.2 2.3z"
          fill="#d9480f"
        />
      </g>

      {/* Curled black cat with amber eyes: outer intro group (<= 4.8s), inner hover/focus group */}
      <g className={autoPlay ? "achoen-cat-intro" : undefined}>
        <g className="achoen-cat-hover">
          {/* Curled wagging tail */}
          <g className={autoPlay ? "achoen-tail-intro" : undefined}>
            <g className="achoen-tail-hover">
              <path
                d="M97.5 49.5c5.8.2 10.6-1.5 11.4-4.8.5-2.1-1.1-3.5-3.1-3.2-1.7.2-2.7 1.3-2.4 2.5"
                fill="none"
                stroke="#1a1a1a"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </g>
          </g>

          {/* Curled lounging body */}
          <ellipse cx="86" cy="48.5" rx="14.5" ry="6.2" fill="#1a1a1a" />
          <path
            d="M78 44.5c4.8-2.1 12.2-1.7 16.5 1.3-3.5-1.1-10.2-1.4-16.5-1.3z"
            fill="#34302e"
          />

          {/* Tucked paws */}
          <ellipse cx="75.5" cy="52.4" rx="3.8" ry="2.1" fill="#1a1a1a" />
          <ellipse cx="83" cy="52.8" rx="3.4" ry="1.9" fill="#262321" />

          {/* Cat head, pointed ears, and bright amber eyes */}
          <g className={autoPlay ? "achoen-head-intro" : undefined}>
            <g className="achoen-head-hover">
              {/* Pointed ears */}
              <path d="M67.8 43.2L66.8 36.6L72.6 40.3Z" fill="#1a1a1a" />
              <path d="M80.2 43.2L81.2 36.6L75.4 40.3Z" fill="#1a1a1a" />
              {/* Warm rust inner ears */}
              <path d="M68.6 41.8L68.1 38.2L71.3 40.3Z" fill="#b45309" />
              <path d="M79.4 41.8L79.9 38.2L76.7 40.3Z" fill="#b45309" />

              {/* Head silhouette */}
              <ellipse cx="74" cy="44.8" rx="7.2" ry="5.8" fill="#1a1a1a" />

              {/* Luminous amber eyes with vertical pupils & catchlights */}
              <ellipse cx="71.2" cy="44.5" rx="1.8" ry="1.5" fill="#f59e0b" />
              <ellipse cx="76.8" cy="44.5" rx="1.8" ry="1.5" fill="#f59e0b" />
              <ellipse cx="71.3" cy="44.5" rx="0.65" ry="1.15" fill="#1a1a1a" />
              <ellipse cx="76.9" cy="44.5" rx="0.65" ry="1.15" fill="#1a1a1a" />
              <circle cx="70.7" cy="43.9" r="0.45" fill="#ffffff" />
              <circle cx="76.3" cy="43.9" r="0.45" fill="#ffffff" />

              {/* Tiny warm nose */}
              <path d="M73.2 46.8h1.6l-.8 1z" fill="#d97706" />
            </g>
          </g>
        </g>
      </g>

      {/* Falling autumn maple leaves (intro plays <= 4.6s on load; hover layer plays on hover/focus) */}
      {autoPlay && (
        <g className="achoen-leaves-intro">
          <path
            className="achoen-leaf achoen-leaf-1"
            d="M34 14l1.5-2 .8 1.2 2-1-.6 2 1.5.9-2 .6.1 1.3-1.6-.9-1.3 1 .1-1.5-1.6-.5z"
            fill="#e04819"
          />
          <path
            className="achoen-leaf achoen-leaf-2"
            d="M84 12l1.5-2 .8 1.2 2-1-.6 2 1.5.9-2 .6.1 1.3-1.6-.9-1.3 1 .1-1.5-1.6-.5z"
            fill="#f59e0b"
          />
          <path
            className="achoen-leaf achoen-leaf-3"
            d="M132 14l1.5-2 .8 1.2 2-1-.6 2 1.5.9-2 .6.1 1.3-1.6-.9-1.3 1 .1-1.5-1.6-.5z"
            fill="#b45309"
          />
        </g>
      )}

      <g className="achoen-leaves-hover">
        <path
          className="achoen-leaf achoen-leaf-1"
          d="M34 14l1.5-2 .8 1.2 2-1-.6 2 1.5.9-2 .6.1 1.3-1.6-.9-1.3 1 .1-1.5-1.6-.5z"
          fill="#e04819"
        />
        <path
          className="achoen-leaf achoen-leaf-2"
          d="M84 12l1.5-2 .8 1.2 2-1-.6 2 1.5.9-2 .6.1 1.3-1.6-.9-1.3 1 .1-1.5-1.6-.5z"
          fill="#f59e0b"
        />
        <path
          className="achoen-leaf achoen-leaf-3"
          d="M132 14l1.5-2 .8 1.2 2-1-.6 2 1.5.9-2 .6.1 1.3-1.6-.9-1.3 1 .1-1.5-1.6-.5z"
          fill="#b45309"
        />
      </g>
    </svg>
  );
}
