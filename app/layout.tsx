import type { Metadata } from "next";
import localFont from "next/font/local";
import { CommandPalette } from "@/components/CommandPalette";
import { FilmGrainOverlay } from "@/components/FilmGrainOverlay";
import { LenisProvider } from "@/components/LenisProvider";
import { LiquidTransitionProvider } from "@/components/LiquidTransition";
import { MercuryCursor } from "@/components/MercuryCursor";
import { MusicPlayer } from "@/components/MusicPlayer";
import { Navbar } from "@/components/Navbar";
import { SystemProvider } from "@/context/SystemContext";
import "./globals.css";

const spaceGrotesk = localFont({
  src: "./fonts/space-grotesk.woff2",
  variable: "--font-space-grotesk",
  weight: "300 700",
  display: "swap",
});

const inter = localFont({
  src: "./fonts/inter.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: "./fonts/jetbrains-mono.woff2",
  variable: "--font-jetbrains-mono",
  weight: "100 800",
  display: "swap",
});

const SITE_TITLE = "Himanshu Tanwar — AI Engineer";
const SITE_DESCRIPTION =
  "AI Engineer architecting end-to-end machine learning systems—from multi-modal planetary vision (VYOM for ISRO / SIH 2026) and semantic LLM gateways (SPARC) to C++ TensorRT INT8 inference pipelines (OPTIC).";
const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "https://himanshutanwar.dev");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s | Himanshu Tanwar",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "Himanshu Tanwar",
    "AI Engineer",
    "Machine Learning",
    "Computer Vision",
    "TensorRT",
    "LLM Systems",
    "PyTorch",
    "Next.js",
  ],
  authors: [{ name: "Himanshu Tanwar" }],
  creator: "Himanshu Tanwar",
  openGraph: {
    type: "website",
    locale: "en_US",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    siteName: "Himanshu Tanwar",
    images: [
      {
        url: "/images/portrait-base.webp",
        width: 1536,
        height: 864,
        alt: "Himanshu Tanwar — AI Engineer",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/images/portrait-base.webp"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[var(--bg-obsidian)] text-[var(--text-ice)] font-sans selection:bg-[var(--accent-cyan-glow)] selection:text-[var(--text-ice)]">
        <SystemProvider>
          <LenisProvider>
            <LiquidTransitionProvider>
              <FilmGrainOverlay />
              <MercuryCursor />
              <Navbar />
              <MusicPlayer />
              <CommandPalette />
              {children}
            </LiquidTransitionProvider>
          </LenisProvider>
        </SystemProvider>
      </body>
    </html>
  );
}
