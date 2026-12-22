import { Inter } from "next/font/google";

/** The staff area's face, kept in its own module so customer pages never preload Inter. */
export const inter = Inter({
  subsets: ["latin", "vietnamese"],
  variable: "--font-sans",
});
