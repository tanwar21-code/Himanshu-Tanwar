export type BenchmarkRow = {
  precision: string;
  fps: string;
  vram: string;
  map: string;
  status: string;
};

export type Project = {
  slug: "vyom" | "sparc" | "optic";
  number: string;
  title: string;
  subtitle: string;
  role: string;
  year: string;
  status: "COMPLETED" | "IN PROGRESS";
  githubUrl: string | null;
  tags: readonly string[];
  summary: string;
  challenge: string;
  architecture: string;
  benchmarks?: readonly BenchmarkRow[];
};

export const PROJECTS: readonly Project[] = [
  {
    slug: "vyom",
    number: "01",
    title: "VYOM",
    subtitle: "Multi-Modal Lunar Image Registration Engine",
    role: "Computer Vision & Full-Stack AI · SIH 2026 (ISRO)",
    year: "2026",
    status: "COMPLETED",
    githubUrl: "https://github.com/tanwar21-code/VYOM.git",
    tags: [
      "Python",
      "FastAPI",
      "React",
      "Phase Congruency",
      "8-DOF Homography",
      "ISRO / SIH 2026",
    ],
    summary:
      "Sun-angle, scale, and modality-invariant feature matching and sub-pixel registration engine aligning ISRO Chandrayaan-2 imagery (OHRC, TMC-2, IIRS) with NASA LRO and JAXA SELENE orbital datasets.",
    challenge:
      "Classical gradient descriptors (SIFT, ORB) fail on lunar polar imagery due to extreme 2°–5° sun elevations causing shadow inversion, 0.25m to 80m spatial resolution gaps across instruments, and repetitive cratered terrain.",
    architecture:
      "Integrates frequency-domain phase congruency for illumination-invariant feature detection, non-linear diffusion filtering, spatial consensus matching across crater rims, and projective 8-DOF homography estimation in a Python/FastAPI backend with React/Vite and Streamlit interfaces.",
  },
  {
    slug: "sparc",
    number: "02",
    title: "SPARC",
    subtitle: "Semantic Proxy for Adaptive Routing & Caching",
    role: "AI Infrastructure & LLM Systems",
    year: "2026",
    status: "COMPLETED",
    githubUrl: "https://github.com/tanwar21-code/sparc-proxy.git",
    tags: [
      "LLM Gateway",
      "Semantic Caching",
      "Adaptive Routing",
      "Python",
      "FastAPI",
      "Vector Embeddings",
    ],
    summary:
      "An intelligent AI proxy server that intercepts application prompts, serves semantically equivalent queries from cache, and routes simple tasks to lightweight local models while reserving frontier cloud models (GPT-4o / Claude) for complex reasoning.",
    challenge:
      "Routing every prompt directly to frontier cloud models wastes compute on trivial requests (like grammar fixes) and pays repeatedly for semantically identical user queries.",
    architecture:
      "Acts as drop-in middleware between applications and model providers—combining vector-embedding semantic similarity caching with complexity-aware routing rules to cut API spend and response latency without sacrificing output quality.",
  },
  {
    slug: "optic",
    number: "03",
    title: "OPTIC",
    subtitle: "Optimized Pipeline for TensorRT INT8 Compute",
    role: "Edge AI & C++ Inference Engineering",
    year: "2026",
    status: "IN PROGRESS",
    githubUrl: null,
    tags: [
      "C++",
      "TensorRT",
      "INT8 Quantization",
      "ONNX",
      "PyTorch",
      "CUDA",
    ],
    summary:
      "Edge-optimized real-time computer vision pipeline taking a fine-tuned PyTorch detection/tracking model through ONNX export, INT8 post-training quantization, and a native C++ TensorRT inference engine targeting 60+ FPS with minimal mAP drop.",
    challenge:
      "Running heavy vision models in Python notebooks caps out around ~12 FPS and bloats VRAM, while naive INT8 post-training quantization degrades small-object detection accuracy without carefully calibrated activation ranges.",
    architecture:
      "End-to-end deployment pipeline: fine-tunes the backbone in PyTorch, exports an ONNX graph, applies entropy-calibrated INT8 quantization, and executes asynchronous inference in a zero-overhead C++ TensorRT runtime.",
    benchmarks: [
      {
        precision: "FP32 (Baseline)",
        fps: "~14 FPS",
        vram: "High (Baseline)",
        map: "100% Ref",
        status: "Baseline",
      },
      {
        precision: "FP16 (Half)",
        fps: "~38 FPS",
        vram: "~52% VRAM",
        map: "-0.3% mAP",
        status: "Verified",
      },
      {
        precision: "INT8 (Calibrated)",
        fps: "Target 60+ FPS",
        vram: "~28% VRAM",
        map: "Calibrating",
        status: "In Progress",
      },
    ],
  },
];

export function getProjectBySlug(slug: string): Project | undefined {
  return PROJECTS.find((project) => project.slug === slug);
}
