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
        background: "#1f4fa8",
      }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="180"
        height="180"
        viewBox="0 0 64 64"
      >
        <path d="M20 16h24v6H27v7h14v6H27v7h17v6H20V16Z" fill="#ffffff" />
      </svg>
    </div>,
    {
      ...size,
    },
  );
}
