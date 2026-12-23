import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#d70018",
      }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="180"
        height="180"
        viewBox="0 0 64 64"
      >
        <circle
          cx="32"
          cy="32"
          r="26"
          fill="#fffaf5"
          stroke="#c2410c"
          strokeWidth="2"
        />
        <path
          d="M16 17l3.2-4 1.5 2.2 4-2-1.1 3.9 3 1.8-4 1.1.3 2.6-3.1-1.8-2.7 2 .2-3-3.3-1z"
          fill="#e04819"
        />
        <path
          d="M32 7l2.5 3.2 4-1.7-1.2 3.8 3.2 1.7-3.9 1.3.4 2.7-3.4-1.8-1.6 2.3-1.6-2.3-3.4 1.8.4-2.7-3.9-1.3 3.2-1.7-1.2-3.8 4 1.7z"
          fill="#d9480f"
        />
        <path
          d="M44 17l3.2-4 1.5 2.2 4-2-1.1 3.9 3 1.8-4 1.1.3 2.6-3.1-1.8-2.7 2 .2-3-3.3-1z"
          fill="#f59e0b"
        />
        <path
          d="M13 46c4-3.8 9.6-4.2 14.4-1.8-3.4 4-8.8 5.6-14.4 4.8z"
          fill="#e04819"
        />
        <path
          d="M37 46c4.2-3.6 9.8-3.8 14.2-1.2-3.2 3.8-8.6 5.2-14.2 4.2z"
          fill="#f59e0b"
        />
        <path
          d="M23 48c4.8-3.2 12.6-3.2 18 0-4.4 3.6-13.6 3.6-18 0z"
          fill="#9a3412"
        />
        <path
          d="M42 43c6.2.4 10.6-2.2 11.2-6.6.4-2.8-1.6-4.6-4.2-4.1-2.1.4-3.3 1.8-3 3.4"
          fill="none"
          stroke="#1a1a1a"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        <ellipse cx="34" cy="41.5" rx="15" ry="8.5" fill="#1a1a1a" />
        <path d="M19 32L17.4 21.8L26.2 27.6Z" fill="#1a1a1a" />
        <path d="M36 32L37.6 21.8L28.8 27.6Z" fill="#1a1a1a" />
        <path d="M20.3 30.2L19.5 24.4L24.4 27.8Z" fill="#b45309" />
        <path d="M34.7 30.2L35.5 24.4L30.6 27.8Z" fill="#b45309" />
        <ellipse cx="27.5" cy="34.5" rx="10.2" ry="8.4" fill="#1a1a1a" />
        <ellipse cx="23.5" cy="34.2" rx="2.6" ry="2.2" fill="#f59e0b" />
        <ellipse cx="31.5" cy="34.2" rx="2.6" ry="2.2" fill="#f59e0b" />
        <ellipse cx="23.6" cy="34.2" rx="0.95" ry="1.7" fill="#1a1a1a" />
        <ellipse cx="31.6" cy="34.2" rx="0.95" ry="1.7" fill="#1a1a1a" />
        <circle cx="22.8" cy="33.3" r="0.7" fill="#ffffff" />
        <circle cx="30.8" cy="33.3" r="0.7" fill="#ffffff" />
        <path d="M26.3 37.6h2.4l-1.2 1.5z" fill="#d97706" />
      </svg>
    </div>,
    {
      ...size,
    },
  );
}
