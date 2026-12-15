"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";

function fitTargets(composer: EffectComposer, width: number, height: number, scale: number) {
  composer.setSize(Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale)));
}

export function BenchPostProcessing(): null {
  const getThree = useThree((s) => s.get);
  const size = useThree((s) => s.size);

  const composerRef = useRef<EffectComposer | null>(null);
  const budget = useRef({ scale: 1, ceiling: 1, seconds: 0, frames: 0, cooldown: 0 });
  const dpr = useThree((s) => s.viewport.dpr);
  useEffect(() => {
    const { gl, scene, camera } = getThree();
    const { width, height } = getThree().size;
    const rt = new THREE.WebGLRenderTarget(
      width, height,
      {
        type: THREE.HalfFloatType,
        samples: Math.min(4, gl.capabilities.maxSamples ?? 4),
      }
    );

    const composer = new EffectComposer(gl, rt);

    // Explicit integer target dimensions. OutputPass still fills the native canvas.
    composer.setPixelRatio(1);
    const renderPass = new RenderPass(scene, camera);

    const gtaoPass = new GTAOPass(scene, camera, width, height);
    gtaoPass.output = GTAOPass.OUTPUT.Default;
    gtaoPass.blendIntensity = 0.62;
    gtaoPass.updateGtaoMaterial({
      radius: 0.135,
      distanceExponent: 1.5,
      thickness: 0.15,
      distanceFallOff: 0.9,
      scale: 1.0,
      samples: 12,
      screenSpaceRadius: false,
    });
    gtaoPass.updatePdMaterial({
      lumaPhi: 10,
      depthPhi: 2,
      normalPhi: 3,
      radius: 4,
      radiusExponent: 1.5,
      rings: 2,
      samples: 12,
    });

    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(gtaoPass);
    composer.addPass(outputPass);

    composerRef.current = composer;

    return () => {
      composerRef.current = null;
      renderPass.dispose();
      gtaoPass.dispose();
      outputPass.dispose();
      composer.dispose();
    };
  }, [getThree]);

  useEffect(() => {
    const composer = composerRef.current;
    if (!composer) return;
    const ceiling = Math.min(dpr, Math.sqrt(2500000 / (size.width * size.height)));
    budget.current = { scale: ceiling, ceiling, seconds: 0, frames: 0, cooldown: 1 };
    fitTargets(composer, size.width, size.height, ceiling);
  }, [dpr, size.height, size.width]);

  useFrame(({ gl, scene, camera }, delta) => {
    const composer = composerRef.current;
    if (!composer) return gl.render(scene, camera);
    const b = budget.current;
    // Ignore pauses. Require sustained pressure and ample headroom before recovery.
    if (b.cooldown > 0) {
      b.cooldown -= delta;
    } else if (delta > 0 && delta < 0.15) {
      b.seconds += delta;
      b.frames++;
      if (b.seconds >= 1.5) {
        const fps = b.frames / b.seconds;
        const floor = Math.min(b.ceiling, 0.85);
        const next = fps < 44 ? Math.max(floor, b.scale - 0.25)
          : fps > 85 ? Math.min(b.ceiling, b.scale + 0.125) : b.scale;
        if (next !== b.scale) {
          fitTargets(composer, size.width, size.height, next);
          b.scale = next;
          b.cooldown = fps < 44 ? 2 : 10;
        }
        b.seconds = b.frames = 0;
      }
    }
    composer.render();
  }, 1);

  return null;
}
