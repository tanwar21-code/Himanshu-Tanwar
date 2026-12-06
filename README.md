# Himanshu Tanwar — AI Engineer Portfolio

> **Live Deployment:** [himanshutanwar.vercel.app](https://himanshutanwar.vercel.app)

A tactile, high-craft personal portfolio built with **Next.js**, **Three.js / GLSL**, **GSAP**, and **Lenis**—combining an **Obsidian & Liquid Chrome** visual system with custom WebGL fluid physics, a hover-triggered dual-layer X-ray portrait reveal, and animated system architecture diagrams.

![Next.js](https://img.shields.io/badge/Next.js-App%20Router-0B0C10?style=for-the-badge&logo=next.js&logoColor=F4F6FA)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-0B0C10?style=for-the-badge&logo=typescript&logoColor=38BDF8)
![Three.js](https://img.shields.io/badge/Three.js-WebGL%20%2F%20GLSL-0B0C10?style=for-the-badge&logo=three.js&logoColor=F4F6FA)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-Styling-0B0C10?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)
![Vercel](https://img.shields.io/badge/Vercel-Deployed-0B0C10?style=for-the-badge&logo=vercel&logoColor=F4F6FA)

---

## Core Features & Interactive Mechanics

* **Multilingual Preloader & Smart Asset Preloading** — Cycles through 6 greetings (*Hello, नमस्ते, Bonjour, こんにちは, Hola, مرحبا*) with a razor-thin `#38BDF8` filament progress bar while preloading fonts and hero WebGL textures before sweeping upward via GSAP `power4.inOut`.
* **Full-Screen WebGL Liquid Hero & Dual-Layer X-Ray Portrait** — Custom GLSL fragment shader blending a sunlit portrait (`uTextureBase`) and a cyan skeletal X-ray layer (`uTextureReveal`) driven by cursor velocity, featuring a chromatic `#38BDF8` refraction edge, click-and-hold radial shockwaves, and a smooth **2-second self-healing decay** back to calm stillness.
* **Adaptive "Mercury" Custom Cursor & Web Audio** — Morphs smoothly into contextual pill badges (`VIEW`, `OPEN`, `COPY`, `X-RAY`) across interactive targets, paired with optional synthesized Web Audio API water/click micro-sounds (muted by default).
* **Selected Work & Animated Architecture Diagrams** — Minimalist typography rows with Lenis velocity-driven kinetic skew, floating shader-distorted previews, Liquid Wave SVG route transitions (`/work/[slug]`), and custom animated SVG system diagrams for each flagship build.
* **Sticky Editorial Dossier (About & Capabilities)** — Asymmetric 40/60 layout featuring a sticky live `IST` clock and availability status, an interactive domain-filtered Tech Index (`AI & ML`, `Full-Stack`, `Systems & Cloud`), a foil-glass **DeepLearning.AI × Stanford Online** verified credential plaque, and a connected 2026 milestones timeline.
* **Liquid Footer CTA** — Echoes the hero's 2-second self-healing liquid physics with one-click copy-to-clipboard email interaction and magnetic social links.

---

## Featured Systems

| # | Project | Domain | Description | Source |
| :- | :--- | :--- | :--- | :--- |
| **01** | **VYOM** | Planetary Computer Vision · ISRO / SIH 2026 | Sun-angle, scale, and modality-invariant feature matching & sub-pixel registration engine for Chandrayaan-2 imagery using phase congruency, non-linear diffusion, and 8-DOF homography. | [GitHub ↗](https://github.com/tanwar21-code/VYOM.git) |
| **02** | **SPARC** | AI Infrastructure & LLM Systems | Semantic proxy server for adaptive LLM routing and vector-embedding caching—slashing API costs and latency by routing simple queries locally and reserving frontier models for complex tasks. | [GitHub ↗](https://github.com/tanwar21-code/sparc-proxy.git) |
| **03** | **OPTIC** | Edge AI & C++ Inference *(In Progress)* | Real-time computer vision deployment pipeline taking PyTorch models through ONNX export, calibrated INT8 quantization, and a native C++ TensorRT engine targeting 60+ FPS. | *In Progress* |

---

## Design System: Obsidian & Liquid Chrome

| Role | Token | Hex / Value |
| :--- | :--- | :--- |
| **Background** | `--bg-obsidian` | `#0B0C10` |
| **Surface** | `--surface-charcoal` | `#16181F` |
| **Dark Glass** | `--surface-glass` | `rgba(22, 24, 31, 0.65)` |
| **Primary Text** | `--text-ice` | `#F4F6FA` |
| **Muted Text** | `--text-slate` | `#8E95A5` |
| **Accent** | `--accent-cyan` | `#38BDF8` |

* **Typography:** `Space Grotesk` (Display) · `Inter` (Body) · `JetBrains Mono` (Telemetry, tags & timestamps)

---

## Tech Stack

* **Framework:** Next.js (App Router, TypeScript)
* **3D & Shaders:** Three.js, React Three Fiber, Drei, Custom GLSL
* **Motion & Scroll:** GSAP, Lenis Smooth Scroll
* **Styling & Icons:** Tailwind CSS, Lucide React
* **Deployment:** Vercel

---

## Local Development

```bash
# 1. Clone the repository
git clone [https://github.com/tanwar21-code/Himanshu-Tanwar.git](https://github.com/tanwar21-code/Himanshu-Tanwar.git)
cd Himanshu-Tanwar

# 2. Install dependencies
npm install

# 3. Run the development server
npm run dev
