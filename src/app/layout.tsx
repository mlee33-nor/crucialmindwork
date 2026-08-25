import type { Metadata } from "next";
import { Geist, Instrument_Serif, Newsreader } from "next/font/google";

import { ThemeProvider } from "@/components/theme";

import "./globals.css";

/**
 * Three faces, three jobs.
 *
 * Geist carries the interface — it has more character than Inter at heavy
 * weights, which matters because the app leans on chunky, tappable elements.
 * Instrument Serif does display headlines only. Newsreader is for essay body,
 * where a reader spends fifteen hundred words at a time.
 */
const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-instrument",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Level Ground", template: "%s · Level Ground" },
  description:
    "Rehearse the conversation you are dreading, out loud, under pressure — then find out what you actually did.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      // next-themes writes data-theme on <html> before paint; without this
      // React logs a hydration mismatch on every load in development.
      suppressHydrationWarning
      className={`${geist.variable} ${instrument.variable} ${newsreader.variable}`}
    >
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
