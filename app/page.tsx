import { AboutBento } from "@/components/AboutBento";
import { HeroCanvas } from "@/components/HeroCanvas";
import { LiquidFooter } from "@/components/LiquidFooter";
import { Preloader } from "@/components/Preloader";
import { SelectedWork } from "@/components/SelectedWork";

export default function Home() {
  return (
    <>
      <Preloader />
      <main className="w-full bg-[var(--bg-obsidian)] text-[var(--text-ice)]">
        <HeroCanvas />
        <SelectedWork />
        <AboutBento />
        <LiquidFooter />
      </main>
    </>
  );
}
