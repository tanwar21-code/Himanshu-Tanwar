"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import * as THREE from "three";
import { BenchLed, EngravedLabel } from "@/components/bench/BenchPrimitives";
import {
  createBenchMaterialSet,
  disposeBenchMaterialSet,
} from "@/components/bench/materials";
import { ProjectArtifactMesh } from "@/components/bench/ProjectArtifacts";
import type { Project } from "@/data/projects";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const MOBILE_QUERY = "(max-width: 767px)";

function subscribeMedia(query: string) {
  return (callback: () => void): (() => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener("change", callback);
    return () => mq.removeEventListener("change", callback);
  };
}

function getMediaSnapshot(query: string): boolean {
  return window.matchMedia(query).matches;
}

function getServerFalseSnapshot(): boolean {
  return false;
}

function createTurntableShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.18,
      size / 2,
      size / 2,
      size * 0.49
    );
    grad.addColorStop(0, "rgba(28, 28, 26, 0.24)");
    grad.addColorStop(0.62, "rgba(28, 28, 26, 0.1)");
    grad.addColorStop(1, "rgba(28, 28, 26, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function ModuleTurntable({
  slug,
  reducedMotion,
  isMobile,
}: {
  slug: Project["slug"];
  reducedMotion: boolean;
  isMobile: boolean;
}): ReactNode {
  const groupRef = useRef<THREE.Group>(null);
  const tier = reducedMotion
    ? "reduced-motion"
    : isMobile
      ? "mobile-low"
      : "desktop-high";

  const materials = useMemo(() => createBenchMaterialSet(tier), [tier]);
  const floorShadow = useMemo(() => {
    const tex = createTurntableShadowTexture();
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
    return { mat, tex };
  }, []);

  useEffect(() => {
    return () => {
      disposeBenchMaterialSet(materials);
    };
  }, [materials]);

  useEffect(() => {
    return () => {
      floorShadow.mat.dispose();
      floorShadow.tex.dispose();
    };
  }, [floorShadow]);

  useFrame((_, rawDelta) => {
    if (reducedMotion || !groupRef.current) return;
    groupRef.current.rotation.y += Math.min(rawDelta, 0.05) * 0.28;
  });

  return (
    <>
      <color attach="background" args={["#F2F0EA"]} />
      <Environment resolution={256} frames={1} environmentIntensity={0.78}>
        <Lightformer
          form="rect"
          intensity={1.55}
          color="#FFFDF8"
          position={[0, 4, 1]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[6, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#DCE7F5"
          position={[4, 2, 3]}
          rotation={[0.2, -0.7, 0]}
          scale={[4, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.0}
          color="#FFE8CE"
          position={[0, 2.2, -4]}
          rotation={[0.45, Math.PI, 0]}
          scale={[6, 1.5, 1]}
        />
      </Environment>
      <ambientLight intensity={0.44} color="#F2F0EA" />
      <directionalLight position={[-3, 5, 4]} intensity={1.4} color="#FFF9F1" />
      <directionalLight position={[4, 3, 3]} intensity={0.78} color="#DCE7F4" />
      <directionalLight position={[0, 3, -3.5]} intensity={0.9} color="#FFE8CE" />

      <group position={[0, -0.04, 0]}>
        {/* Precision Chamfered Inspection Turntable with Titanium Rim */}
        <mesh position={[0, -0.022, 0]} receiveShadow material={materials.beadAluminum}>
          <cylinderGeometry args={[0.72, 0.76, 0.04, 64]} />
        </mesh>
        <mesh
          position={[0, -0.001, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.titanium}
        >
          <torusGeometry args={[0.715, 0.008, 12, 64]} />
        </mesh>
        {/* Clean Baked Radial Floor Shadow Decal Under Turntable */}
        <mesh
          position={[0, -0.044, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          material={floorShadow.mat}
        >
          <planeGeometry args={[2.1, 2.1]} />
        </mesh>
        <group ref={groupRef} rotation={[0, 0.45, 0]}>
          <ProjectArtifactMesh
            slug={slug}
            materials={materials}
            animated={!reducedMotion}
          />
        </group>
      </group>
    </>
  );
}

/**
 * Functional Block Module Hero Stage rendered on `/work/[slug]` pages.
 * Pauses frameloop offscreen and falls back cleanly on mobile/reduced-motion.
 */
export function CaseStudyModuleHero({
  slug,
  number,
  title,
}: {
  slug: Project["slug"];
  number: string;
  title: string;
}): ReactNode {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  const prefersReducedMotion = useSyncExternalStore(
    subscribeMedia(REDUCED_MOTION_QUERY),
    () => getMediaSnapshot(REDUCED_MOTION_QUERY),
    getServerFalseSnapshot
  );
  const isMobile = useSyncExternalStore(
    subscribeMedia(MOBILE_QUERY),
    () => getMediaSnapshot(MOBILE_QUERY),
    getServerFalseSnapshot
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setInView(entries[0].isIntersecting);
      },
      { threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (isMobile) {
    return (
      <div className="bench-surface-aluminum flex items-center justify-between rounded-xl px-5 py-4">
        <div className="flex items-center gap-3">
          <BenchLed tone="orange" />
          <EngravedLabel>
            HARDWARE BLOCK {number} {"//"} {title}
          </EngravedLabel>
        </div>
        <span className="font-mono text-[10px] tracking-[0.14em] text-[var(--bench-ink-muted)] uppercase">
          FUNCTIONAL SPEC
        </span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="bench-surface-aluminum relative h-64 w-full overflow-hidden rounded-xl sm:h-72"
    >
      <div className="pointer-events-none absolute top-3 left-4 z-10 flex items-center gap-2.5">
        <BenchLed tone="orange" />
        <EngravedLabel>
          HARDWARE BLOCK {number} {"//"} {title}
        </EngravedLabel>
      </div>

      <Canvas
        dpr={[1, 2]}
        frameloop={!inView ? "never" : prefersReducedMotion ? "demand" : "always"}
        camera={{ position: [0.95, 0.85, 1.35], fov: 35, near: 0.1, far: 20 }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
      >
        <ModuleTurntable
          slug={slug}
          reducedMotion={prefersReducedMotion}
          isMobile={isMobile}
        />
      </Canvas>
    </div>
  );
}
