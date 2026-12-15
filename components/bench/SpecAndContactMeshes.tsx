"use client";

import { PartRow } from "./PartRow";
import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  type MutableRefObject,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
} from "react";
import * as THREE from "three";
import type { BenchMaterialSet } from "@/components/bench/materials";
import type { BenchQualityTier, SpecInspectMode } from "@/components/bench/stations";
import { CONTACT_IDENTITY, TEARDOWN_LAYERS } from "@/data/teardown";

export type ContactPassAction = "email" | "github" | "linkedin";

interface CardHitRect {
  action: ContactPassAction;
  x: number;
  y: number;
  w: number;
  h: number;
}

const PASS_HIT_RECTS: readonly CardHitRect[] = [
  { action: "email", x: 92, y: 1018, w: 912, h: 152 },
  { action: "github", x: 1028, y: 1018, w: 452, h: 152 },
  { action: "linkedin", x: 1504, y: 1018, w: 452, h: 152 },
];

const CARD_W = 2048;
const CARD_H = 1280;

function resolveHandwritingFontFamily(): string {
  if (typeof window === "undefined") {
    return '"Caveat", "Segoe Print", cursive';
  }
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-handwriting")
    .trim();
  return raw ? `${raw}, "Segoe Print", cursive` : '"Segoe Print", cursive';
}

function createCurledExamSheetGeometry(): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(0.96, 1.24, 24, 32);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const halfW = 0.96 * 0.5;
  const halfH = 1.24 * 0.5;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const vFromTop = THREE.MathUtils.clamp((halfH - y) / (halfH * 2), 0, 1);
    const uRight = THREE.MathUtils.clamp((x + halfW) / (halfW * 2), 0, 1);

    const freeWeight = Math.pow(Math.max(0, (vFromTop - 0.16) / 0.84), 1.65);
    const cornerLift = Math.pow(uRight, 2.2) * freeWeight * 0.018;
    const ripple = Math.sin(uRight * Math.PI * 1.4) * freeWeight * 0.005;

    pos.setZ(i, cornerLift + ripple);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Station D Clipboard Sheet Artwork:
 * - Strict crisp geometric sans/mono typography for ALL technical capabilities & metrics
 * - Expressive handwritten font reserved strictly for personal candidate header, annotations & signature
 */
function drawExamSheetCanvas(canvas: HTMLCanvasElement, handFont: string): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#FCFBF7";
  ctx.fillRect(0, 0, w, h);

  const vignette = ctx.createRadialGradient(
    w * 0.5,
    h * 0.45,
    w * 0.22,
    w * 0.5,
    h * 0.5,
    h * 0.72
  );
  vignette.addColorStop(0, "rgba(255, 255, 255, 0)");
  vignette.addColorStop(1, "rgba(205, 198, 184, 0.2)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);

  // Margin rule lines
  ctx.strokeStyle = "rgba(214, 72, 58, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, 0);
  ctx.lineTo(120, h);
  ctx.moveTo(128, 0);
  ctx.lineTo(128, h);
  ctx.stroke();

  // Horizontal technical engineering spec grid rules
  ctx.strokeStyle = "rgba(74, 112, 168, 0.16)";
  ctx.lineWidth = 1.5;
  for (let y = 266; y <= h - 68; y += 54) {
    ctx.beginPath();
    ctx.moveTo(52, y);
    ctx.lineTo(w - 52, y);
    ctx.stroke();
  }

  // Header metadata in crisp monospace
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillStyle = "#475569";
  ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText("DOC // HT-SPEC-2026   ·   CLICK CLIPBOARD TO INSPECT", 156, 98);

  // Handwritten candidate title (reserved personal touch)
  ctx.fillStyle = "#0F172A";
  ctx.font = `700 84px ${handFont}`;
  ctx.fillText("Himanshu Tanwar", 156, 128);

  // Hand-drawn signal orange underline
  ctx.strokeStyle = "#EF632F";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(156, 218);
  ctx.quadraticCurveTo(380, 210, 620, 216);
  ctx.stroke();

  // Right hand-inked seal note
  ctx.save();
  ctx.translate(w - 172, 164);
  ctx.rotate(-0.08);
  ctx.strokeStyle = "#EF632F";
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 82, 38, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#EF632F";
  ctx.font = `700 32px ${handFont}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("AI ENG '26", 0, 2);
  ctx.restore();

  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  const drawTechHeading = (label: string, note: string, y: number) => {
    ctx.fillStyle = "#EF632F";
    ctx.font = '700 26px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(label, 156, y);

    const lw = ctx.measureText(label).width;
    ctx.fillStyle = "#D95D24";
    ctx.font = `700 32px ${handFont}`;
    ctx.fillText(note, 176 + lw, y + 1);

    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(156, y + 12);
    ctx.lineTo(w - 72, y + 12);
    ctx.stroke();
  };

  const drawTechRow = (tag: string, body: string, y: number, marginNote?: string) => {
    if (marginNote) {
      ctx.fillStyle = "#EF632F";
      ctx.font = `700 32px ${handFont}`;
      ctx.fillText(marginNote, 68, y + 1);
    }
    ctx.fillStyle = "#0F172A";
    ctx.font = '700 23px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(tag, 156, y);

    ctx.fillStyle = "#1E293B";
    ctx.font = '600 23px "Space Grotesk", ui-sans-serif, sans-serif';
    ctx.fillText(body, 368, y);
  };

  // SECTION 01: Core Technical Specification (Crystal-clear clean typeface)
  drawTechHeading("01 // HARDWARE & SOFTWARE STACK", "(6-layer teardown match)", 298);
  drawTechRow("AI / ML", "Python · PyTorch · TensorRT (INT8) · CUDA · ONNX", 354, "*");
  drawTechRow("LLM SYS", "Semantic Routing · FAISS · RAG Pipelines · FastAPI", 408);
  drawTechRow("DATA / CV", "OpenCV · NumPy · Pandas · Scikit-Learn · SIFT", 462);
  drawTechRow("WEB / APP", "Next.js · TypeScript · React Native · Node.js · C++", 516);

  // SECTION 02: Verified Engineering Systems
  drawTechHeading("02 // BENCH SYSTEMS & TARGETS", "(bench cartridges)", 602);
  drawTechRow("01 VYOM", "Multi-Modal Lunar Image Registration (TMC-2 / OHRC)", 658, "01");
  drawTechRow("02 SPARC", "Semantic Proxy & Adaptive LLM Cost/Latency Router", 712, "02");
  drawTechRow("03 OPTIC", "PyTorch -> ONNX -> Entropy INT8 -> C++ TensorRT", 766, "03");
  drawTechRow("04 SANCTUARY", "AI Wellness Companion · 30D Mood · 4-7-8 Grounding", 820, "04");
  drawTechRow("05 SAKSHAM", "Disaster Preparedness & Timed Drills Platform", 874, "05");

  // Handwritten pen circle annotation around OPTIC -> TensorRT
  ctx.strokeStyle = "rgba(255, 77, 0, 0.72)";
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(836, 759, 98, 22, -0.02, 0, Math.PI * 2);
  ctx.stroke();

  // SECTION 03: Verified Credentials
  drawTechHeading("03 // VERIFIED CREDENTIALS", "(certificate left)", 964);
  drawTechRow("STANFORD ML", "DeepLearning.AI × Stanford Online Specialization", 1020, "✓");
  drawTechRow("DOMAINS", "Supervised ML · Neural Nets · Recommenders · RL", 1074);
  drawTechRow("BASE LAB", "New Delhi, India  ·  Available for AI Engineering", 1128);

  // Handwritten architecture sketch note
  ctx.save();
  ctx.translate(160, 1218);
  ctx.strokeStyle = "rgba(30, 41, 59, 0.55)";
  ctx.lineWidth = 2.4;
  ctx.strokeRect(0, 0, 236, 82);
  ctx.strokeRect(298, 0, 236, 82);
  ctx.strokeRect(596, 0, 260, 82);
  ctx.beginPath();
  ctx.moveTo(236, 41);
  ctx.lineTo(294, 41);
  ctx.moveTo(534, 41);
  ctx.lineTo(592, 41);
  ctx.stroke();
  ctx.fillStyle = "#1E293B";
  ctx.font = `600 30px ${handFont}`;
  ctx.textAlign = "center";
  ctx.fillText("Query / Sensor", 118, 50);
  ctx.fillText("Cache / INT8", 416, 50);
  ctx.fillText("Deterministic Out", 726, 50);
  ctx.restore();

  // Clean Footer Contacts + Signature
  ctx.fillStyle = "#0F172A";
  ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText("MAIL: hitanwar@hotmail.com   ·   GH: tanwar21-code", 156, 1418);

  ctx.fillStyle = "#1E293B";
  ctx.font = `700 54px ${handFont}`;
  ctx.textAlign = "right";
  ctx.fillText("— Himanshu Tanwar", w - 82, 1540);
}

function drawTeardownConsoleCanvas(
  canvas: HTMLCanvasElement,
  activeIdx: number,
  isExpanded: boolean
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const layer = TEARDOWN_LAYERS[activeIdx] ?? TEARDOWN_LAYERS[4];

  ctx.fillStyle = "#0E1116";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = isExpanded ? layer.accentColor : "#2B3442";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.fillStyle = layer.accentColor;
  ctx.fillRect(18, 22, 12, h - 44);

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = '700 26px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillStyle = layer.accentColor;
  ctx.fillText(
    `${layer.layerNumber} // ${layer.hardwarePart.toUpperCase()}  ->  ${layer.discipline.toUpperCase()}`,
    48,
    24
  );

  ctx.font = '600 22px "Space Grotesk", ui-sans-serif, sans-serif';
  ctx.fillStyle = "#E2E8F0";
  ctx.fillText(layer.skills.join(" · "), 48, 74, w - 76);

  ctx.font = '600 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillStyle = "#94A3B8";
  ctx.fillText(
    isExpanded
      ? "TEARDOWN EXPANDED · CLICK LAYER OR SPEC TO INSPECT"
      : "HOVER / CLICK STACK TO EXPLODE 6-LAYER ARCHITECTURE",
    48,
    132
  );
}

/**
 * Station E Engineering Credential Artwork (`SILICON BENCH · ENGINEERING ACCESS PASS`).
 */
function drawAccessPassCanvas(
  canvas: HTMLCanvasElement,
  emailCopied: boolean,
  hoveredAction: ContactPassAction | null,
  qrBitmap: ImageBitmap | null
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Anodized Brushed Titanium Metallic Substrate
  const metalGrad = ctx.createLinearGradient(0, 0, w, h);
  metalGrad.addColorStop(0, "#E4E2DA");
  metalGrad.addColorStop(0.35, "#D3D0C6");
  metalGrad.addColorStop(0.7, "#E8E6DE");
  metalGrad.addColorStop(1, "#C4C1B6");
  ctx.fillStyle = metalGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle brushed horizontal lathe grain lines
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 2;
  for (let y = 0; y < h; y += 14) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Machined Outer Perimeter Keyline & Corner Alignment Crosses
  ctx.strokeStyle = "#2A2D34";
  ctx.lineWidth = 5;
  ctx.strokeRect(36, 36, w - 72, h - 72);
  ctx.strokeStyle = "rgba(42, 45, 52, 0.3)";
  ctx.lineWidth = 2;
  ctx.strokeRect(52, 52, w - 104, h - 104);

  // Subtle architectural circuit watermark behind center
  ctx.save();
  ctx.strokeStyle = "rgba(42, 45, 52, 0.08)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w * 0.56, h * 0.44, 190, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w * 0.56, h * 0.44, 146, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Top Header Strip: Issuer & Pass Classification
  ctx.fillStyle = "#17191E";
  ctx.fillRect(52, 52, w - 104, 134);

  // Status Indicator Dot beside Issuer
  ctx.fillStyle = emailCopied ? "#9EDBC4" : "#EF632F";
  ctx.beginPath();
  ctx.arc(112, 119, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillStyle = "#E5E3DA";
  ctx.font = '700 44px "Space Grotesk", ui-sans-serif, sans-serif';
  ctx.fillText(CONTACT_IDENTITY.issuer, 148, 82);

  ctx.fillStyle = "#A5A6A0";
  ctx.font = '600 20px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(CONTACT_IDENTITY.credential, 150, 136);

  // Top Right Identification Plaque (`HT-001`)
  ctx.textAlign = "right";
  ctx.fillStyle = "#EF632F";
  ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText("IDENTIFICATION", w - 96, 82);
  ctx.fillStyle = "#E5E3DA";
  ctx.font = '700 40px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(CONTACT_IDENTITY.id, w - 96, 116);

  // NFC Contactless Arcs next to Physical Smart Chip Slot (`x ~ 470, y ~ 430`)
  ctx.save();
  ctx.strokeStyle = "rgba(23, 25, 30, 0.55)";
  ctx.lineWidth = 5;
  for (const r of [24, 42, 60]) {
    ctx.beginPath();
    ctx.arc(470, 425, r, -Math.PI * 0.34, Math.PI * 0.34);
    ctx.stroke();
  }
  ctx.fillStyle = "#4B505B";
  ctx.font = '600 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = "left";
  ctx.fillText("HT-001", 470, 495);
  ctx.restore();

  // Collaborator Status Indicator Pill (turns green & displays CONTACT COPIED on click)
  const pillX = 96;
  const pillY = 238;
  const pillW = 690;
  const pillH = 62;
  ctx.fillStyle = emailCopied ? "#13291E" : "#191C1D";
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 10);
  ctx.fill();
  ctx.strokeStyle = emailCopied ? "#9EDBC4" : "#EF632F";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = emailCopied ? "#9EDBC4" : "#EF632F";
  ctx.beginPath();
  ctx.arc(pillX + 34, pillY + pillH / 2, 10, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = emailCopied ? "#9EDBC4" : "#E5E3DA";
  ctx.font = '700 24px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(
    emailCopied
      ? "STATUS: CONTACT COPIED  ✓"
      : `STATUS: ${CONTACT_IDENTITY.status}`,
    pillX + 62,
    pillY + pillH / 2 + 1
  );

  // Embossed Engineer Identity Block (Lower Left-Center)
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
  ctx.font = '700 76px "Space Grotesk", ui-sans-serif, sans-serif';
  ctx.fillText(CONTACT_IDENTITY.name.toUpperCase(), 98, 668);
  ctx.fillStyle = "#191C1D";
  ctx.fillText(CONTACT_IDENTITY.name.toUpperCase(), 96, 665);

  ctx.fillStyle = "#EF632F";
  ctx.font = '700 30px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(CONTACT_IDENTITY.department, 98, 764);

  ctx.fillStyle = "#484B52";
  ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(
    `SILICON BENCH  ·  ${CONTACT_IDENTITY.location.toUpperCase()}`,
    98,
    812
  );

  // Right Side Laser-Engraved QR Code Bay (`/images/qr.png` if present, otherwise show the pass number)
  const qrBoxSize = 474;
  const qrBoxX = w - 96 - qrBoxSize;
  const qrBoxY = 238;
  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.beginPath();
  ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 16);
  ctx.fill();
  ctx.strokeStyle = "#2A2D34";
  ctx.lineWidth = 3;
  ctx.stroke();

  if (qrBitmap) {
    ctx.drawImage(
      qrBitmap,
      qrBoxX + 26,
      qrBoxY + 26,
      qrBoxSize - 52,
      qrBoxSize - 52
    );
  } else {
    ctx.textAlign = "center";
    ctx.fillStyle = "#2A2D34";
    ctx.font = "700 78px monospace";
    ctx.fillText(CONTACT_IDENTITY.id, qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxSize / 2 + 24);
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#2A2D34";
  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(qrBitmap ? "SCAN // LINKTREE" : "ENGINEERING PASS", qrBoxX + qrBoxSize / 2, qrBoxY + qrBoxSize + 18);

  // Bottom Interactive 3-Button Access Strip (Email, GitHub, LinkedIn)
  PASS_HIT_RECTS.forEach((rect) => {
    const isHov = hoveredAction === rect.action;
    const isEmail = rect.action === "email";

    ctx.fillStyle =
      isEmail && emailCopied ? "#13291E" : isHov ? "#232730" : "#14161B";
    ctx.beginPath();
    ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 16);
    ctx.fill();

    ctx.strokeStyle =
      isEmail && emailCopied
        ? "#9EDBC4"
        : isHov
        ? "#EF632F"
        : "rgba(228, 212, 180, 0.35)";
    ctx.lineWidth = isHov || (isEmail && emailCopied) ? 4 : 2.5;
    ctx.stroke();

    ctx.textBaseline = "middle";
    if (isEmail) {
      ctx.beginPath();
      ctx.arc(rect.x + 48, rect.y + rect.h / 2, 12, 0, Math.PI * 2);
      ctx.fillStyle = emailCopied ? "#9EDBC4" : "#EF632F";
      ctx.fill();

      ctx.textAlign = "left";
      ctx.fillStyle = "#E5E3DA";
      ctx.font = '600 32px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(CONTACT_IDENTITY.email, rect.x + 82, rect.y + rect.h / 2 + 1);

      const badgeW = 286;
      const badgeH = 74;
      const badgeX = rect.x + rect.w - badgeW - 24;
      const badgeY = rect.y + (rect.h - badgeH) / 2;
      ctx.fillStyle = emailCopied ? "#9EDBC4" : isHov ? "#F3784A" : "#EF632F";
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 10);
      ctx.fill();

      ctx.textAlign = "center";
      ctx.fillStyle = emailCopied ? "#191C1D" : "#E5E3DA";
      ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(
        emailCopied ? "CONTACT COPIED ✓" : "COPY EMAIL",
        badgeX + badgeW / 2,
        rect.y + rect.h / 2 + 1
      );
    } else {
      const title = rect.action === "github" ? "GITHUB  ↗" : "LINKEDIN  ↗";
      const sub =
        rect.action === "github"
          ? CONTACT_IDENTITY.githubHandle
          : CONTACT_IDENTITY.linkedinHandle;

      ctx.textAlign = "center";
      ctx.fillStyle = isHov ? "#F3784A" : "#E5E3DA";
      ctx.font = '700 30px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(title, rect.x + rect.w / 2, rect.y + 58);

      ctx.fillStyle = "#94A3B8";
      ctx.font = '500 20px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(sub, rect.x + rect.w / 2, rect.y + 106);
    }
  });
}

function drawReaderDisplayCanvas(
  canvas: HTMLCanvasElement,
  emailCopied: boolean,
  isSeated: boolean
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = emailCopied ? "#0F2419" : "#191C1D";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = emailCopied ? "#9EDBC4" : isSeated ? "#EF632F" : "#777B78";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.fillStyle = emailCopied ? "#9EDBC4" : isSeated ? "#E8BA65" : "#777B78";
  ctx.beginPath();
  ctx.arc(46, h / 2, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = '700 32px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillStyle = emailCopied ? "#9EDBC4" : "#E5E3DA";
  ctx.fillText(
    emailCopied
      ? "CONTACT COPIED  ✓   //   EMAIL COPIED"
      : isSeated
      ? "PASS HT-001 SEATED   ·   CLICK CARD ACTIONS"
      : "SILICON BENCH DISPENSER   ·   STANDBY",
    82,
    h / 2 + 2
  );
}

/**
 * Station D (Gallery-Lit Certificate + 6-Layer Engineer's Hardware Teardown + Inspectable Clipboard)
 * and Station E (Dispenser -> Reader Slot Animation + Metallic SILICON BENCH Access Pass).
 */
export function SpecAndContactMeshes({
  materials,
  qualityTier,
  pointerRef,
  isSpecActive,
  specInspectMode,
  isContactActive,
  emailCopied,
  certHovered,
  clipHovered,
  teardownHovered,
  activeTeardownLayer,
  hoveredContactAction,
  onCertificateHover,
  onClipboardHover,
  onTeardownHover,
  onTeardownLayerHover,
  onContactActionHover,
}: {
  materials: BenchMaterialSet;
  qualityTier: BenchQualityTier;
  pointerRef: MutableRefObject<{ x: number; y: number }>;
  isSpecActive: boolean;
  specInspectMode: SpecInspectMode;
  isContactActive: boolean;
  emailCopied: boolean;
  certHovered: boolean;
  clipHovered: boolean;
  teardownHovered: boolean;
  activeTeardownLayer: number;
  hoveredContactAction: ContactPassAction | null;
  onCertificateHover: (hovered: boolean) => void;
  onClipboardHover: (hovered: boolean) => void;
  onTeardownHover: (hovered: boolean) => void;
  onTeardownLayerHover: (layerIdx: number | null) => void;
  onContactActionHover: (action: ContactPassAction | null) => void;
}): ReactNode {
  const certGroupRef = useRef<THREE.Group>(null);
  const clipGroupRef = useRef<THREE.Group>(null);
  const teardownGroupRef = useRef<THREE.Group>(null);
  const teardownLayerRefs = useRef<THREE.Group[]>([]);
  const teardownRodsRef = useRef<THREE.Group>(null);
  const accessCardGroupRef = useRef<THREE.Group>(null);
  const accessCardMeshRef = useRef<THREE.Mesh>(null);
  const certHitRef = useRef<THREE.Mesh>(null);
  const clipHitRef = useRef<THREE.Mesh>(null);
  const certStrutsRef = useRef<THREE.Group>(null);
  const clipStrutsRef = useRef<THREE.Group>(null);
  const stationDLightRef = useRef<THREE.RectAreaLight>(null);
  const readerLedRef = useRef<THREE.Mesh>(null);

  const raycaster = useRef(new THREE.Raycaster());
  const ndcVec = useRef(new THREE.Vector2());
  const lastCertHoverRef = useRef(false);
  const lastClipHoverRef = useRef(false);
  const lastTdHoverRef = useRef(false);
  const lastTdLayerRef = useRef<number | null>(null);
  const lastContactActionRef = useRef<ContactPassAction | null>(null);

  const teardownAnimRef = useRef(0);
  const cardAnimRef = useRef(0);
  const readerSeatedRef = useRef(false);

  const examMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const examCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const examTexRef = useRef<THREE.CanvasTexture | null>(null);

  const tdConsoleMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const tdConsoleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const tdConsoleTexRef = useRef<THREE.CanvasTexture | null>(null);

  const passMatRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const passCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const passTexRef = useRef<THREE.CanvasTexture | null>(null);
  const qrBitmapRef = useRef<ImageBitmap | null>(null);

  const readerDispMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const readerDispCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const readerDispTexRef = useRef<THREE.CanvasTexture | null>(null);
  const lastReaderKeyRef = useRef("");
  const lastPassKeyRef = useRef("");

  const curledSheetGeo = useMemo(() => createCurledExamSheetGeometry(), []);

  // Illuminated DeepLearning.AI × Stanford ML Certificate Plaque
  const certPlate = useMemo(() => {
    const loader = new THREE.TextureLoader();
    const tex = loader.load("/images/certificate.png");
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color("#FFFFFF"),
      emissiveMap: tex,
      emissiveIntensity: 0.14,
      normalMap: materials.paperNormalMap,
      normalScale: new THREE.Vector2(0.03, 0.03),
      roughness: 0.34,
      metalness: 0.01,
      envMapIntensity: 0.45,
    });
    return { mat, tex };
  }, [materials.paperNormalMap]);

  // Clipboard Texture Setup
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1400;
    canvas.height = 1810;
    drawExamSheetCanvas(canvas, '"Caveat", "Segoe Print", cursive');

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    tex.needsUpdate = true;

    examCanvasRef.current = canvas;
    examTexRef.current = tex;
    if (examMatRef.current) {
      examMatRef.current.map = tex;
      examMatRef.current.needsUpdate = true;
    }

    let active = true;
    document.fonts.ready.then(() => {
      if (!active || !examCanvasRef.current || !examTexRef.current) return;
      drawExamSheetCanvas(examCanvasRef.current, resolveHandwritingFontFamily());
      examTexRef.current.needsUpdate = true;
    });

    return () => {
      active = false;
      tex.dispose();
      examTexRef.current = null;
      examCanvasRef.current = null;
    };
  }, []);

  // Teardown Console Index Strip Texture
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 192;
    drawTeardownConsoleCanvas(canvas, 4, false);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    tdConsoleCanvasRef.current = canvas;
    tdConsoleTexRef.current = tex;
    if (tdConsoleMatRef.current) {
      tdConsoleMatRef.current.map = tex;
      tdConsoleMatRef.current.emissiveMap = tex;
      tdConsoleMatRef.current.needsUpdate = true;
    }
    return () => {
      tex.dispose();
      tdConsoleTexRef.current = null;
      tdConsoleCanvasRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!tdConsoleCanvasRef.current || !tdConsoleTexRef.current) return;
    drawTeardownConsoleCanvas(
      tdConsoleCanvasRef.current,
      activeTeardownLayer,
      specInspectMode === "teardown" || teardownHovered
    );
    tdConsoleTexRef.current.needsUpdate = true;
  }, [activeTeardownLayer, specInspectMode, teardownHovered]);

  // Station E SILICON BENCH Access Pass + Optional public/images/qr.png Loader
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    drawAccessPassCanvas(canvas, false, null, null);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    tex.needsUpdate = true;

    passCanvasRef.current = canvas;
    passTexRef.current = tex;
    if (passMatRef.current) {
      passMatRef.current.map = tex;
      passMatRef.current.needsUpdate = true;
    }

    let mounted = true;
    fetch("/api/qr")
      .then((res) => (res.status === 200 ? res.blob() : null))
      .then((blob) => (blob ? createImageBitmap(blob) : null))
      .then((bitmap) => {
        if (!mounted || !bitmap) {
          bitmap?.close();
          return;
        }
        qrBitmapRef.current = bitmap;
        if (passCanvasRef.current && passTexRef.current) {
          drawAccessPassCanvas(
            passCanvasRef.current,
            emailCopied,
            hoveredContactAction,
            bitmap
          );
          passTexRef.current.needsUpdate = true;
        }
      })
      .catch(() => {
        // Keep the pass number visible if the supplied image is unavailable
      });

    return () => {
      mounted = false;
      tex.dispose();
      passTexRef.current = null;
      passCanvasRef.current = null;
      qrBitmapRef.current?.close();
      qrBitmapRef.current = null;
    };
    // Initialized once on mount; state redraws handled cleanly in effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!passCanvasRef.current || !passTexRef.current) return;
    drawAccessPassCanvas(
      passCanvasRef.current,
      emailCopied,
      hoveredContactAction,
      qrBitmapRef.current
    );
    passTexRef.current.needsUpdate = true;
  }, [emailCopied, hoveredContactAction]);

  // Station E Reader Status Display Canvas
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 160;
    drawReaderDisplayCanvas(canvas, false, false);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    readerDispCanvasRef.current = canvas;
    readerDispTexRef.current = tex;
    if (readerDispMatRef.current) {
      readerDispMatRef.current.map = tex;
      readerDispMatRef.current.emissiveMap = tex;
      readerDispMatRef.current.needsUpdate = true;
    }
    return () => {
      tex.dispose();
      readerDispTexRef.current = null;
      readerDispCanvasRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!readerDispCanvasRef.current || !readerDispTexRef.current) return;
    drawReaderDisplayCanvas(
      readerDispCanvasRef.current,
      emailCopied,
      readerSeatedRef.current
    );
    readerDispTexRef.current.needsUpdate = true;
  }, [emailCopied, isContactActive]);

  // One-time initial transforms on animated refs (prevents R3F commit snaps!)
  useEffect(() => {
    if (certGroupRef.current && !certGroupRef.current.userData.init) {
      certGroupRef.current.position.set(-0.98, 0.056, 0.06);
      certGroupRef.current.rotation.set(-Math.PI / 2 + 0.04, 0, 0);
      certGroupRef.current.scale.setScalar(0.88);
      certGroupRef.current.userData.init = true;
    }
    if (clipGroupRef.current && !clipGroupRef.current.userData.init) {
      clipGroupRef.current.position.set(0.98, 0.06, 0.06);
      clipGroupRef.current.rotation.set(-Math.PI / 2 + 0.04, 0, 0);
      clipGroupRef.current.scale.setScalar(0.88);
      clipGroupRef.current.userData.init = true;
    }
    if (accessCardGroupRef.current && !accessCardGroupRef.current.userData.init) {
      accessCardGroupRef.current.position.set(0, 0.14, -0.74);
      accessCardGroupRef.current.rotation.set(-Math.PI / 2 + 0.04, 0, 0);
      accessCardGroupRef.current.scale.setScalar(0.76);
      accessCardGroupRef.current.userData.init = true;
    }
    if (readerLedRef.current && !readerLedRef.current.userData.init) {
      readerLedRef.current.material = materials.safetyOrangeLed;
      readerLedRef.current.userData.init = true;
    }
    if (certStrutsRef.current && !certStrutsRef.current.userData.init) {
      certStrutsRef.current.rotation.x = 1.48;
      certStrutsRef.current.scale.y = 0.08;
      certStrutsRef.current.userData.init = true;
    }
    if (clipStrutsRef.current && !clipStrutsRef.current.userData.init) {
      clipStrutsRef.current.rotation.x = 1.48;
      clipStrutsRef.current.scale.y = 0.08;
      clipStrutsRef.current.userData.init = true;
    }
    if (teardownRodsRef.current && !teardownRodsRef.current.userData.init) {
      teardownRodsRef.current.scale.y = 0.25;
      teardownRodsRef.current.userData.init = true;
    }
    teardownLayerRefs.current.forEach((grp, idx) => {
      if (grp && !grp.userData.init) {
        grp.position.set(0, 0.02 + idx * 0.052, 0);
        grp.userData.init = true;
      }
    });
  }, [materials.safetyOrangeLed]);

  useEffect(() => {
    return () => {
      certPlate.mat.dispose();
      certPlate.tex.dispose();
      curledSheetGeo.dispose();
    };
  }, [certPlate, curledSheetGeo]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.25);
    const isReduced = qualityTier === "reduced-motion";
    const damp = isReduced ? 1 : 1 - Math.exp(-dt * 9);

    // 1. Raycast Station D (Certificate, Teardown Stack Layers, Clipboard) & Station E (Pass buttons)
    if (!isReduced) {
      ndcVec.current.set(pointerRef.current.x, pointerRef.current.y);
      raycaster.current.setFromCamera(ndcVec.current, state.camera);

      if (isSpecActive) {
        const hitCert =
          certHitRef.current !== null &&
          raycaster.current.intersectObject(certHitRef.current, false).length > 0;
        const hitClip =
          clipHitRef.current !== null &&
          raycaster.current.intersectObject(clipHitRef.current, false).length > 0;

        let hitLayerIdx: number | null = null;
        if (teardownGroupRef.current) {
          const tdHits = raycaster.current.intersectObject(
            teardownGroupRef.current,
            true
          );
          if (tdHits.length > 0) {
            let obj: THREE.Object3D | null = tdHits[0].object;
            while (obj && obj.userData?.teardownLayer === undefined) {
              obj = obj.parent;
            }
            if (typeof obj?.userData?.teardownLayer === "number") {
              hitLayerIdx = obj.userData.teardownLayer;
            } else {
              hitLayerIdx = activeTeardownLayer;
            }
          }
        }
        const hitTd = hitLayerIdx !== null;

        if (hitCert !== lastCertHoverRef.current) {
          lastCertHoverRef.current = hitCert;
          onCertificateHover(hitCert);
        }
        if (hitClip !== lastClipHoverRef.current) {
          lastClipHoverRef.current = hitClip;
          onClipboardHover(hitClip);
        }
        if (hitTd !== lastTdHoverRef.current) {
          lastTdHoverRef.current = hitTd;
          onTeardownHover(hitTd);
        }
        if (hitLayerIdx !== lastTdLayerRef.current) {
          lastTdLayerRef.current = hitLayerIdx;
          onTeardownLayerHover(hitLayerIdx);
        }
      } else {
        if (lastCertHoverRef.current) {
          lastCertHoverRef.current = false;
          onCertificateHover(false);
        }
        if (lastClipHoverRef.current) {
          lastClipHoverRef.current = false;
          onClipboardHover(false);
        }
        if (lastTdHoverRef.current) {
          lastTdHoverRef.current = false;
          onTeardownHover(false);
        }
        if (lastTdLayerRef.current !== null) {
          lastTdLayerRef.current = null;
          onTeardownLayerHover(null);
        }
      }

      if (isContactActive && accessCardMeshRef.current && cardAnimRef.current > 0.72) {
        const cardHits = raycaster.current.intersectObject(
          accessCardMeshRef.current,
          false
        );
        let nextAction: ContactPassAction | null = null;
        if (cardHits.length > 0 && cardHits[0].uv) {
          const cx = cardHits[0].uv.x * CARD_W;
          const cy = (1 - cardHits[0].uv.y) * CARD_H;
          for (const rect of PASS_HIT_RECTS) {
            if (
              cx >= rect.x &&
              cx <= rect.x + rect.w &&
              cy >= rect.y &&
              cy <= rect.y + rect.h
            ) {
              nextAction = rect.action;
              break;
            }
          }
        }
        if (nextAction !== lastContactActionRef.current) {
          lastContactActionRef.current = nextAction;
          onContactActionHover(nextAction);
        }
      } else if (lastContactActionRef.current !== null) {
        lastContactActionRef.current = null;
        onContactActionHover(null);
      }
    }

    // 2. Station D Illumination Boost (brightens certificate & inspect target dynamically)
    if (stationDLightRef.current) {
      const targetIntensity =
        isSpecActive ? (specInspectMode !== "none" ? 1.1 : 0.7) : 0.12;
      stationDLightRef.current.intensity = THREE.MathUtils.lerp(
        stationDLightRef.current.intensity,
        targetIntensity,
        damp
      );
      const targetLightX =
        specInspectMode === "clipboard"
          ? 3.7
          : specInspectMode === "teardown"
          ? 2.8
          : 2.35;
      stationDLightRef.current.position.x = THREE.MathUtils.lerp(
        stationDLightRef.current.position.x,
        targetLightX,
        damp
      );
    }

    // 3. Certificate & Struts (rises upright and stays vividly readable)
    if (certStrutsRef.current) {
      const targetScale = isSpecActive ? 1.0 : 0.08;
      const targetRotX = isSpecActive ? 0.4 : 1.48;
      certStrutsRef.current.scale.y = THREE.MathUtils.lerp(
        certStrutsRef.current.scale.y,
        targetScale,
        damp
      );
      certStrutsRef.current.rotation.x = THREE.MathUtils.lerp(
        certStrutsRef.current.rotation.x,
        targetRotX,
        damp
      );
    }
    if (certGroupRef.current) {
      const targetY = isSpecActive ? 0.52 : 0.056;
      const targetZ = isSpecActive ? -0.04 : 0.06;
      const targetRotX = isSpecActive
        ? -0.18 + (!isReduced ? pointerRef.current.y * 0.025 : 0)
        : -Math.PI / 2 + 0.04;
      const targetRotY = isSpecActive ? 0.1 : 0;
      const targetScale = isSpecActive ? (certHovered ? 0.94 : 0.9) : 0.86;

      certGroupRef.current.position.y = THREE.MathUtils.lerp(
        certGroupRef.current.position.y,
        targetY,
        damp
      );
      certGroupRef.current.position.z = THREE.MathUtils.lerp(
        certGroupRef.current.position.z,
        targetZ,
        damp
      );
      certGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        certGroupRef.current.rotation.x,
        targetRotX,
        damp
      );
      certGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        certGroupRef.current.rotation.y,
        targetRotY,
        damp
      );
      const ns = THREE.MathUtils.lerp(certGroupRef.current.scale.x, targetScale, damp);
      certGroupRef.current.scale.setScalar(ns);
    }

    // 4. Engineer's 6-Layer Teardown Exploded Animation
    const wantsExplode =
      isSpecActive && (specInspectMode === "teardown" || teardownHovered);
    const targetTd = wantsExplode ? 1 : 0;
    teardownAnimRef.current = THREE.MathUtils.lerp(
      teardownAnimRef.current,
      targetTd,
      isReduced ? 1 : 1 - Math.exp(-dt * 7.5)
    );
    const ex = teardownAnimRef.current;

    if (teardownRodsRef.current) {
      teardownRodsRef.current.scale.y = 0.42 + ex * 0.46;
    }

    teardownLayerRefs.current.forEach((grp, idx) => {
      if (!grp) return;
      const compactY = 0.02 + idx * 0.024;
      const explodedY = 0.03 + idx * 0.112;
      const targetY = THREE.MathUtils.lerp(compactY, explodedY, ex);
      const isSelected = wantsExplode && activeTeardownLayer === idx;
      const targetZ = isSelected ? 0.074 : 0;
      grp.position.y = THREE.MathUtils.lerp(grp.position.y, targetY, damp);
      grp.position.z = THREE.MathUtils.lerp(grp.position.z, targetZ, damp);
    });

    // 5. Inspectable Technical Clipboard (rotates square to inspection camera on click)
    if (clipStrutsRef.current) {
      const targetScale = isSpecActive ? 1.0 : 0.08;
      const targetRotX = isSpecActive ? 0.4 : 1.48;
      clipStrutsRef.current.scale.y = THREE.MathUtils.lerp(
        clipStrutsRef.current.scale.y,
        targetScale,
        damp
      );
      clipStrutsRef.current.rotation.x = THREE.MathUtils.lerp(
        clipStrutsRef.current.rotation.x,
        targetRotX,
        damp
      );
    }
    if (clipGroupRef.current) {
      const isInspectingClip = isSpecActive && specInspectMode === "clipboard";
      const targetY = isInspectingClip ? 0.57 : isSpecActive ? 0.58 : 0.06;
      const targetZ = isInspectingClip ? 0.08 : isSpecActive ? -0.02 : 0.06;
      const targetRotX = isInspectingClip
        ? -0.06
        : isSpecActive
        ? -0.16 + (!isReduced ? pointerRef.current.y * 0.025 : 0)
        : -Math.PI / 2 + 0.04;
      const targetRotY = isInspectingClip ? 0 : isSpecActive ? -0.12 : 0;
      const targetScale = isInspectingClip
        ? 0.82
        : isSpecActive
        ? clipHovered
          ? 0.93
          : 0.9
        : 0.86;

      clipGroupRef.current.position.y = THREE.MathUtils.lerp(
        clipGroupRef.current.position.y,
        targetY,
        damp
      );
      clipGroupRef.current.position.z = THREE.MathUtils.lerp(
        clipGroupRef.current.position.z,
        targetZ,
        damp
      );
      clipGroupRef.current.rotation.x = THREE.MathUtils.lerp(
        clipGroupRef.current.rotation.x,
        targetRotX,
        damp
      );
      clipGroupRef.current.rotation.y = THREE.MathUtils.lerp(
        clipGroupRef.current.rotation.y,
        targetRotY,
        damp
      );
      const ns = THREE.MathUtils.lerp(clipGroupRef.current.scale.x, targetScale, damp);
      clipGroupRef.current.scale.setScalar(ns);
    }

    // 6. Station E SILICON BENCH Access Pass: Dispenser -> Reader Slot Sequence
    const targetCardP = isContactActive ? 1 : 0;
    const prevCardP = cardAnimRef.current;
    const nextCardP = isReduced
      ? targetCardP
      : targetCardP >= 0.5
      ? Math.min(1, prevCardP + dt / 1.25)
      : Math.max(0, prevCardP - dt / 0.85);
    cardAnimRef.current = nextCardP;

    const isSeated = nextCardP >= 0.86;
    readerSeatedRef.current = isSeated;
    const readerKey = `${emailCopied ? 1 : 0}-${isSeated ? 1 : 0}`;
    if (
      readerKey !== lastReaderKeyRef.current &&
      readerDispCanvasRef.current &&
      readerDispTexRef.current
    ) {
      lastReaderKeyRef.current = readerKey;
      drawReaderDisplayCanvas(readerDispCanvasRef.current, emailCopied, isSeated);
      readerDispTexRef.current.needsUpdate = true;
    }

    // Synchronous GPU-frame texture sync for the Pass face when emailCopied or QR loads
    const passKey = `${emailCopied ? 1 : 0}-${hoveredContactAction ?? "none"}-${qrBitmapRef.current ? 1 : 0}`;
    if (
      passKey !== lastPassKeyRef.current &&
      passCanvasRef.current &&
      passTexRef.current
    ) {
      lastPassKeyRef.current = passKey;
      drawAccessPassCanvas(
        passCanvasRef.current,
        emailCopied,
        hoveredContactAction,
        qrBitmapRef.current
      );
      passTexRef.current.needsUpdate = true;
    }

    if (readerLedRef.current) {
      readerLedRef.current.material = emailCopied
        ? materials.sageLed
        : isSeated
        ? materials.amberLed
        : materials.safetyOrangeLed;
    }

    if (accessCardGroupRef.current) {
      let cy = 0.14;
      let cz = -0.74;
      let rotX = -Math.PI / 2 + 0.04;
      let sc = 0.76;

      if (nextCardP < 0.44) {
        // Stage 1: Slide horizontally forward out of low-profile Rear Dispenser cassette mouth
        const s1 = nextCardP / 0.44;
        const e1 = s1 * s1 * (3 - 2 * s1);
        cz = THREE.MathUtils.lerp(-0.74, 0.02, e1);
        cy = THREE.MathUtils.lerp(0.14, 0.28, e1);
        rotX = THREE.MathUtils.lerp(-Math.PI / 2 + 0.04, -1.05, e1);
        sc = THREE.MathUtils.lerp(0.76, 0.96, e1);
      } else {
        // Stage 2: Pitch upright cleanly and seat bottom bezel into Copper Reader Slot
        const s2 = THREE.MathUtils.clamp((nextCardP - 0.44) / 0.44, 0, 1);
        const e2 = s2 * s2 * (3 - 2 * s2);
        cz = THREE.MathUtils.lerp(0.02, 0.06, e2);
        cy = THREE.MathUtils.lerp(0.28, 0.64, e2);
        rotX = THREE.MathUtils.lerp(-1.05, -0.18, e2);
        sc = THREE.MathUtils.lerp(0.96, hoveredContactAction ? 1.015 : 1.0, e2);
      }

      const hoverY = !isReduced && isSeated ? pointerRef.current.y * 0.05 : 0;
      const hoverX = !isReduced && isSeated ? pointerRef.current.x * 0.09 : 0;

      accessCardGroupRef.current.position.set(0, cy, cz);
      accessCardGroupRef.current.rotation.set(rotX + hoverY, hoverX, 0);
      accessCardGroupRef.current.scale.setScalar(sc);
    }
  });

  return (
    <group name="stations-d-e-props">
      {/* Dedicated Station D Warm Inspection Illumination */}
      <rectAreaLight
        ref={stationDLightRef}
        position={[2.35, 1.35, 0.85]}
        intensity={0.12}
        width={2.2} height={0.95}
        rotation={[-0.8, 0, 0]}
        color="#FFF9EE"
      />

      {/* ===================================================================
          STATION D: Brightened Certificate + 6-Layer Teardown + Inspectable Clipboard
         =================================================================== */}
      <group position={[2.8, 0.04, -0.1]}>
        {/* Left Certificate Bed & Struts */}
        <group name="station-d-cert-hardware">
          <RoundedBox
            args={[1.08, 0.024, 0.11]}
            radius={0.006}
            smoothness={3}
            position={[-0.98, 0.012, 0.14]}
            castShadow
            receiveShadow
            material={materials.matteCarbon}
          />
          <group ref={certStrutsRef} position={[-0.98, 0.02, -0.35]}>
            {([-0.3, 0.3] as const).map((dx) => (
              <RoundedBox
                key={dx}
                args={[0.04, 0.42, 0.028]}
                radius={0.008}
                smoothness={2}
                position={[dx, 0.21, 0]}
                castShadow
                material={materials.titanium}
              />
            ))}
          </group>
        </group>

        {/* Center 6-Layer Engineer's Hardware Teardown Unit */}
        <group
          ref={teardownGroupRef}
          position={[0, 0.012, 0.02]}
          name="station-d-teardown-device"
        >
          {/* Telescoping Corner Stainless Alignment Columns */}
          <group ref={teardownRodsRef} position={[0, 0.01, 0]}>
            {(
              [
                [-0.27, -0.32],
                [0.27, -0.32],
                [-0.27, 0.32],
                [0.27, 0.32],
              ] as const
            ).map(([rx, rz]) => (
              <mesh
                key={`${rx}-${rz}`}
                position={[rx, 0.34, rz]}
                material={materials.titaniumLathe}
              >
                <cylinderGeometry args={[0.01, 0.01, 0.68, 12]} />
              </mesh>
            ))}
          </group>

          {/* L1 (idx 0): Motherboard -> Software Engineering */}
          <group
            ref={(el) => {
              if (el) teardownLayerRefs.current[0] = el;
            }}
            userData={{ teardownLayer: 0 }}
          >
            {specInspectMode === "teardown" && activeTeardownLayer === 0 && (
              <LayerIndicator index={0} />
            )}
            <RoundedBox
              args={[0.58, 0.022, 0.68]}
              radius={0.006}
              smoothness={2}
              castShadow
              receiveShadow
              material={materials.matteCarbon}
            />
            <mesh position={[0, 0.012, -0.29]} material={materials.titanium}>
              <boxGeometry args={[0.42, 0.018, 0.04]} />
            </mesh>
            <PartRow count={32} pitch={0.012} center={[0, 0.012, 0.3]} size={[0.008, 0.002, 0.05]} material={materials.foil} />
            <PartRow count={16} pitch={0.022} center={[0, 0.0116, 0]} size={[0.002, 0.001, 0.54]} material={materials.copper} />
            <RoundedBox args={[0.21, 0.016, 0.21]} radius={0.004} position={[0, 0.02, 0]} material={materials.recessDark} />
          </group>

          {/* L2 (idx 1): Network Controller -> LLM Systems & APIs */}
          <group
            ref={(el) => {
              if (el) teardownLayerRefs.current[1] = el;
            }}
            userData={{ teardownLayer: 1 }}
          >
            {specInspectMode === "teardown" && activeTeardownLayer === 1 && (
              <LayerIndicator index={1} />
            )}
            <RoundedBox
              args={[0.52, 0.02, 0.6]}
              radius={0.006}
              smoothness={2}
              castShadow
              material={materials.recessDark}
            />
            <PartRow count={3} pitch={0.14} size={[0.115, 0.026, 0.105]} center={[0, 0.023, 0.223]} material={materials.titanium} />
            <PartRow count={3} pitch={0.14} size={[0.092, 0.016, 0.004]} center={[0, 0.023, 0.276]} material={materials.recessDark} />
            <PartRow count={12} pitch={0.028} size={[0.003, 0.001, 0.31]} center={[0, 0.0106, 0.01]} material={materials.copper} />
            <PartRow count={2} pitch={0.18} size={[0.135, 0.016, 0.135]} center={[0, 0.019, -0.12]} material={materials.siliconDie} />
            <mesh position={[0.18, 0.012, -0.22]} material={materials.sageLed}>
              <boxGeometry args={[0.08, 0.006, 0.015]} />
            </mesh>
          </group>

          {/* L3 (idx 2): Memory Module -> Data Engineering */}
          <group
            ref={(el) => {
              if (el) teardownLayerRefs.current[2] = el;
            }}
            userData={{ teardownLayer: 2 }}
          >
            {specInspectMode === "teardown" && activeTeardownLayer === 2 && (
              <LayerIndicator index={2} />
            )}
            <RoundedBox
              args={[0.5, 0.018, 0.56]}
              radius={0.005}
              smoothness={2}
              castShadow
              material={materials.matteCarbon}
            />
            {[-0.17, -0.062, 0.046, 0.154].map(z => (
              <PartRow key={z} count={6} pitch={0.069} size={[0.055, 0.016, 0.086]} center={[0, 0.017, z]} material={materials.mattePolymer} />
            ))}
            <PartRow count={36} pitch={0.012} size={[0.008, 0.002, 0.056]} center={[0, 0.01, 0.244]} material={materials.foil} />
          </group>

          {/* L4 (idx 3): Graphics Accelerator -> Computer Vision & Inference */}
          <group
            ref={(el) => {
              if (el) teardownLayerRefs.current[3] = el;
            }}
            userData={{ teardownLayer: 3 }}
          >
            {specInspectMode === "teardown" && activeTeardownLayer === 3 && (
              <LayerIndicator index={3} />
            )}
            <RoundedBox
              args={[0.52, 0.024, 0.58]}
              radius={0.006}
              smoothness={2}
              castShadow
              material={materials.titanium}
            />
            <PartRow count={2} pitch={0.22} center={[0, 0.016, -0.05]} size={[0.195, 0.008, 0.29]} material={materials.copper} />
            <PartRow count={30} pitch={0.013} size={[0.005, 0.018, 0.27]} center={[0, 0.029, -0.05]} material={materials.brushedAluminum} />
            <PartRow count={8} pitch={0.052} size={[0.042, 0.013, 0.068]} center={[0, 0.0185, 0.166]} material={materials.siliconDie} />
            <mesh position={[0, 0.015, 0.24]} material={materials.amberLed}>
              <boxGeometry args={[0.32, 0.005, 0.012]} />
            </mesh>
          </group>

          {/* L5 (idx 4): Processor (AI Core Die) -> AI & Machine Learning */}
          <group
            ref={(el) => {
              if (el) teardownLayerRefs.current[4] = el;
            }}
            userData={{ teardownLayer: 4 }}
          >
            {specInspectMode === "teardown" && activeTeardownLayer === 4 && (
              <LayerIndicator index={4} />
            )}
            <RoundedBox
              args={[0.48, 0.018, 0.52]}
              radius={0.005}
              smoothness={2}
              castShadow
              material={materials.copper}
            />
            <RoundedBox
              args={[0.24, 0.016, 0.24]}
              radius={0.004}
              smoothness={2}
              position={[0, 0.017, 0]}
              material={materials.siliconDie}
            />
            <RoundedBox args={[0.198, 0.009, 0.198]} radius={0.003} position={[0, 0.0295, 0]} material={materials.brushedAluminum} />
            <PartRow count={16} pitch={0.023} size={[0.013, 0.01, 0.024]} center={[0, 0.014, 0.155]} material={materials.mattePolymer} />
            <mesh position={[0, 0.012, 0.21]} material={materials.sageLed}>
              <boxGeometry args={[0.18, 0.005, 0.012]} />
            </mesh>
          </group>

          {/* L6 (idx 5): Outer Enclosure -> Product Development */}
          <group
            ref={(el) => {
              if (el) teardownLayerRefs.current[5] = el;
            }}
            userData={{ teardownLayer: 5 }}
          >
            {specInspectMode === "teardown" && activeTeardownLayer === 5 && (
              <LayerIndicator index={5} />
            )}
            <RoundedBox
              args={[0.58, 0.026, 0.68]}
              radius={0.01}
              smoothness={3}
              castShadow
              receiveShadow
              material={materials.beadAluminum}
            />
            <PartRow count={21} pitch={0.019} size={[0.011, 0.002, 0.37]} center={[0, 0.0135, -0.025]} material={materials.recessDark} />
            <mesh position={[0, 0.015, 0.28]} material={materials.safetyOrange}>
              <boxGeometry args={[0.24, 0.006, 0.024]} />
            </mesh>
          </group>

          {/* Front Tilted Teardown Telemetry Index Display */}
          <group position={[0, 0.022, 0.46]} rotation={[-0.45, 0, 0]}>
            <RoundedBox
              args={[0.66, 0.13, 0.022]}
              radius={0.005}
              smoothness={2}
              castShadow
              material={materials.matteCarbon}
            />
            <mesh position={[0, 0, 0.013]}>
              <planeGeometry args={[0.62, 0.108]} />
              <meshStandardMaterial
                ref={tdConsoleMatRef}
                color="#0E1116"
                emissive="#FFFFFF"
                emissiveIntensity={0.85}
                roughness={0.62}
                metalness={0.04}
              />
            </mesh>
          </group>
        </group>

        {/* Right Clipboard Cradle & Drafting Pen */}
        <group name="station-d-clip-hardware">
          <RoundedBox
            args={[0.92, 0.022, 0.1]}
            radius={0.006}
            smoothness={3}
            position={[0.98, 0.012, 0.2]}
            castShadow
            receiveShadow
            material={materials.matteCarbon}
          />
          <group ref={clipStrutsRef} position={[0.98, 0.02, -0.32]}>
            {([-0.26, 0.26] as const).map((dx) => (
              <RoundedBox
                key={dx}
                args={[0.038, 0.44, 0.028]}
                radius={0.008}
                smoothness={2}
                position={[dx, 0.22, 0]}
                castShadow
                material={materials.titanium}
              />
            ))}
          </group>

          {/* Precision Mechanical Drafting Pen */}
          <group
            name="station-d-drafting-pen"
            position={[0.88, 0.024, 0.57]}
            rotation={[0, 0.2, Math.PI / 2]}
          >
            <mesh castShadow material={materials.titanium}>
              <cylinderGeometry args={[0.016, 0.016, 0.46, 6]} />
            </mesh>
            <mesh position={[0, -0.06, 0]} material={materials.safetyOrange}>
              <cylinderGeometry args={[0.019, 0.019, 0.022, 18]} />
            </mesh>
            <mesh position={[0, -0.26, 0]} castShadow material={materials.copper}>
              <cylinderGeometry args={[0.017, 0.004, 0.08, 18]} />
            </mesh>
          </group>
        </group>

        {/* Illuminated Left ML Certificate Plaque (rotation/position owned by useFrame) */}
        <group ref={certGroupRef}>
          <RoundedBox
            args={[1.2, 0.92, 0.024]}
            radius={0.012}
            smoothness={4}
            castShadow
            receiveShadow
            material={materials.foil}
          />
          <RoundedBox
            args={[1.14, 0.86, 0.012]}
            radius={0.006}
            smoothness={2}
            position={[0, 0, 0.008]}
            material={materials.recessDark}
          />
          <mesh ref={certHitRef} position={[0, 0, 0.015]} material={certPlate.mat}>
            <planeGeometry args={[1.1, 0.825]} />
          </mesh>
          <mesh position={[0, 0, 0.017]} material={materials.displayGlass}>
            <planeGeometry args={[1.1, 0.825]} />
          </mesh>
        </group>

        {/* Inspectable Right Technical Spec Clipboard */}
        <group ref={clipGroupRef}>
          <RoundedBox
            args={[1.06, 1.35, 0.024]}
            radius={0.016}
            smoothness={4}
            castShadow
            receiveShadow
            material={materials.matteCarbon}
          />
          <RoundedBox
            args={[0.96, 1.24, 0.005]}
            radius={0.003}
            smoothness={2}
            position={[-0.012, -0.01, 0.013]}
            rotation={[0, 0, 0.018]}
            material={materials.warmCeramic}
          />
          <mesh
            ref={clipHitRef}
            geometry={curledSheetGeo}
            position={[0, -0.018, 0.018]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              ref={examMatRef}
              normalMap={materials.paperNormalMap}
              normalScale={[0.045, 0.045]}
              roughness={0.72}
              metalness={0.01}
              envMapIntensity={0.34}
            />
          </mesh>
          {/* Aluminum Spring Clipboard Jaw */}
          <group position={[0, 0.615, 0.024]}>
            <RoundedBox
              args={[0.44, 0.072, 0.014]}
              radius={0.005}
              smoothness={2}
              material={materials.titanium}
            />
            <RoundedBox
              args={[0.42, 0.06, 0.02]}
              radius={0.006}
              smoothness={3}
              position={[0, -0.014, 0.014]}
              castShadow
              material={materials.brushedAluminum}
            />
            <mesh position={[0, 0.05, 0.004]} material={materials.brushedAluminum}>
              <torusGeometry args={[0.032, 0.007, 12, 24]} />
            </mesh>
          </group>
        </group>
      </group>

      {/* ===================================================================
          STATION E: SILICON BENCH CREDENTIAL DISPENSER & READER SLOT
         =================================================================== */}
      <group position={[7.2, 0.052, -0.1]}>
        {/* Rear Low-Profile Credential Dispensing Cassette Housing */}
        <group name="station-e-dispenser" position={[0, 0.14, -0.78]}>
          <RoundedBox
            args={[2.02, 0.24, 1.3]}
            radius={0.018}
            smoothness={3}
            castShadow
            receiveShadow
            material={materials.matteCarbon}
          />
          {/* Brushed Aluminum Top Service Lid */}
          <RoundedBox
            args={[1.94, 0.028, 1.24]}
            radius={0.008}
            smoothness={2}
            position={[0, 0.124, 0]}
            castShadow
            material={materials.beadAluminum}
          />
          {/* Horizontal Dispensing Mouth Throat Molded Polymer Collar */}
          <RoundedBox
            args={[1.74, 0.068, 0.036]}
            radius={0.008}
            smoothness={2}
            position={[0, 0.01, 0.642]}
            material={materials.mattePolymer}
          />
          <mesh position={[0, 0.01, 0.652]} material={materials.recessDark}>
            <boxGeometry args={[1.68, 0.044, 0.022]} />
          </mesh>
          {/* Subtle Internal Throat Guide LED */}
          <mesh position={[0, 0.044, 0.652]} material={materials.amberLed}>
            <boxGeometry args={[1.58, 0.008, 0.006]} />
          </mesh>
        </group>

        {/* Foreground Slanted Card Reading Slot + Contact Bus */}
        <group name="station-e-reader-slot" position={[0, 0.034, 0.08]}>
          <RoundedBox
            args={[1.98, 0.064, 0.32]}
            radius={0.014}
            smoothness={3}
            castShadow
            receiveShadow
            material={materials.mattePolymer}
          />
          {/* Copper Wiper Contact Channel inside Reader */}
          <mesh position={[0, 0.034, -0.02]} material={materials.copper}>
            <boxGeometry args={[1.68, 0.006, 0.04]} />
          </mesh>
          {/* Illuminated Front Reader Status Light Bar (Turns Green on Copy!) */}
          <mesh ref={readerLedRef} position={[0, 0.01, 0.162]}>
            <boxGeometry args={[1.76, 0.012, 0.01]} />
          </mesh>

          {/* Tilted Reader Status Mini Display */}
          <group position={[0, 0.024, 0.35]} rotation={[-0.78, 0, 0]}>
            <RoundedBox
              args={[1.18, 0.17, 0.024]}
              radius={0.006}
              smoothness={2}
              castShadow
              material={materials.recessDark}
            />
            <mesh position={[0, 0, 0.013]}>
              <planeGeometry args={[1.12, 0.145]} />
              <meshStandardMaterial
                ref={readerDispMatRef}
                color="#0D1015"
                emissive="#FFFFFF"
                emissiveIntensity={0.86}
                roughness={0.62}
                metalness={0.04}
              />
            </mesh>
          </group>
        </group>

        {/* Metallic SILICON BENCH Engineering Access Pass (emits from dispenser into slot!) */}
        <group ref={accessCardGroupRef}>
          <RoundedBox
            args={[1.88, 1.185, 0.028]}
            radius={0.055}
            smoothness={4}
            castShadow
            receiveShadow
            material={materials.titanium}
          />

          {/* Interactive Access Pass Faceplate */}
          <mesh ref={accessCardMeshRef} position={[0, 0, 0.015]}>
            <planeGeometry args={[1.835, 1.145]} />
            <meshPhysicalMaterial
              ref={passMatRef}
              roughness={0.56}
              metalness={0.035}
              clearcoat={0.12}
              clearcoatRoughness={0.18}
              envMapIntensity={0.58}
            />
          </mesh>

          {/* Physical Gold Smart-Contact Pad Chip (Worn Gold Foil PBR) */}
          <group position={[-0.64, 0.095, 0.018]}>
            <RoundedBox
              args={[0.22, 0.165, 0.008]}
              radius={0.016}
              smoothness={3}
              castShadow
              material={materials.foil}
            />
            <mesh position={[0, 0, 0.0045]} material={materials.recessDark}>
              <boxGeometry args={[0.21, 0.005, 0.002]} />
            </mesh>
            <mesh position={[-0.04, 0, 0.0045]} material={materials.recessDark}>
              <boxGeometry args={[0.005, 0.155, 0.002]} />
            </mesh>
            <mesh position={[0.04, 0, 0.0045]} material={materials.recessDark}>
              <boxGeometry args={[0.005, 0.155, 0.002]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

function LayerIndicator({ index }: { index: number }) {
  const depth = [0.34, 0.3, 0.28, 0.29, 0.26, 0.34][index];
  return (
    <mesh position={[0, 0, depth + 0.002]}>
      <boxGeometry args={[0.16, 0.007, 0.004]} />
      <meshBasicMaterial color={TEARDOWN_LAYERS[index].accentColor} />
    </mesh>
  );
}
