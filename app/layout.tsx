import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { FilmGrainOverlay } from "@/components/FilmGrainOverlay";
import { LenisProvider } from "@/components/LenisProvider";
import { LiquidTransitionProvider } from "@/components/LiquidTransition";
import { MercuryCursor } from "@/components/MercuryCursor";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Himanshu Tanwar",
  description: "Obsidian & Liquid Chrome portfolio workspace.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[var(--bg-obsidian)] text-[var(--text-ice)] font-sans selection:bg-[var(--accent-cyan-glow)] selection:text-[var(--text-ice)]">
        <LenisProvider>
          <LiquidTransitionProvider>
            <FilmGrainOverlay />
            <MercuryCursor />
            <Navbar />
            {children}
          </LiquidTransitionProvider>
        </LenisProvider>
      </body>
    </html>
  );
}
