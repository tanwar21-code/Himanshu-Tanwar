"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

export function BenchPostProcessing(): null {
  const getThree = useThree((s) => s.get);
  const size = useThree((s) => s.size);

  const composerRef = useRef<EffectComposer | null>(null);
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

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.055,
      0.26,
      3.2
    );
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(gtaoPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    composerRef.current = composer;

    return () => {
      composerRef.current = null;
      renderPass.dispose();
      gtaoPass.dispose();
      bloomPass.dispose();
      outputPass.dispose();
      composer.dispose();
    };
    // Initialized once per mount; resizes handled in effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [getThree]);

  useEffect(() => {
    const composer = composerRef.current;
    if (!composer) return;
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);
  }, [dpr, size.height, size.width]);

  useFrame(({ gl, scene, camera }) => {
    if (!composerRef.current) return gl.render(scene, camera);
    composerRef.current.render();
  }, 1);

  return null;
}
