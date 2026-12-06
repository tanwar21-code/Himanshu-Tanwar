import { Preloader } from "@/components/Preloader";

export default function Home() {
  return (
    <>
      <Preloader />
      <main className="min-h-screen w-full bg-[var(--bg-obsidian)] text-[var(--text-ice)]" />
    </>
  );
}
