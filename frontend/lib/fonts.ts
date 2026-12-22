import { Be_Vietnam_Pro } from "next/font/google";

/** The shop's face: drawn for Vietnamese, so stacked accents stay clear at every weight. */
export const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});
