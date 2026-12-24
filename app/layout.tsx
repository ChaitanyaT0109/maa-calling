import type { Metadata, Viewport } from "next";
import {
  Anek_Devanagari,
  Anek_Kannada,
  Anek_Tamil,
  Anek_Telugu,
  Figtree,
  Fraunces,
  Noto_Serif_Devanagari,
  Noto_Serif_Kannada,
  Noto_Serif_Tamil,
  Noto_Serif_Telugu,
} from "next/font/google";
import { ViewTransition } from "react";
import "./globals.css";

// Display: a warm, slightly old-fashioned serif for headlines and letters.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

// Interface text.
const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
});

// Telugu and Hindi, from an Indian type foundry, matched to the Latin faces.
const anekTelugu = Anek_Telugu({
  variable: "--font-anek-telugu",
  subsets: ["telugu"],
  display: "swap",
});

const notoSerifTelugu = Noto_Serif_Telugu({
  variable: "--font-noto-serif-telugu",
  subsets: ["telugu"],
  display: "swap",
});

// The other scripts load only on pages that use them.
const anekDevanagari = Anek_Devanagari({
  variable: "--font-anek-devanagari",
  subsets: ["devanagari"],
  display: "swap",
  preload: false,
});

const notoSerifDevanagari = Noto_Serif_Devanagari({
  variable: "--font-noto-serif-devanagari",
  subsets: ["devanagari"],
  display: "swap",
  preload: false,
});

const anekTamil = Anek_Tamil({
  variable: "--font-anek-tamil",
  subsets: ["tamil"],
  display: "swap",
  preload: false,
});

const notoSerifTamil = Noto_Serif_Tamil({
  variable: "--font-noto-serif-tamil",
  subsets: ["tamil"],
  display: "swap",
  preload: false,
});

const anekKannada = Anek_Kannada({
  variable: "--font-anek-kannada",
  subsets: ["kannada"],
  display: "swap",
  preload: false,
});

const notoSerifKannada = Noto_Serif_Kannada({
  variable: "--font-noto-serif-kannada",
  subsets: ["kannada"],
  display: "swap",
  preload: false,
});

const fontVariables = [
  fraunces,
  figtree,
  anekTelugu,
  notoSerifTelugu,
  anekDevanagari,
  notoSerifDevanagari,
  anekTamil,
  notoSerifTamil,
  anekKannada,
  notoSerifKannada,
]
  .map((font) => font.variable)
  .join(" ");

export const metadata: Metadata = {
  title: {
    default: "Trunk Call",
    template: "%s | Trunk Call",
  },
  description:
    "An AI telephone operator that gets families talking again, in Telugu, Hindi, Tamil, Kannada and more.",
};

export const viewport: Viewport = {
  themeColor: "#fbf5e6",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${fontVariables} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {/* Every page change leaves downward and arrives upward. */}
        <ViewTransition enter="page-arrive" exit="page-leave" default="none">
          {children}
        </ViewTransition>
      </body>
    </html>
  );
}
