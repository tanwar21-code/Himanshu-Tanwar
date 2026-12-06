import { HeroCanvas } from "@/components/HeroCanvas";
import { Preloader } from "@/components/Preloader";

export default function Home() {
  return (
    <>
      <Preloader />
      <main className="w-full bg-[var(--bg-obsidian)] text-[var(--text-ice)]">
        <HeroCanvas />
      </main>
    </>
  );
}
