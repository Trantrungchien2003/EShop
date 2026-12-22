import { Be_Vietnam_Pro, Inter } from "next/font/google";

export const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans",
});

/** The shop's face: drawn for Vietnamese, so stacked accents stay clear at every weight. */
export const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});
