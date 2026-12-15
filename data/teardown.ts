export interface TeardownLayerSpec {
  id:
    | "motherboard"
    | "network"
    | "memory"
    | "graphics"
    | "processor"
    | "enclosure";
  layerNumber: string;
  hardwarePart: string;
  discipline: string;
  accentColor: string;
  summary: string;
  skills: readonly string[];
  projects: readonly string[];
}

/**
 * Six-layer hardware architecture mapping Himanshu Tanwar's engineering stack
 * bottom-to-top inside the Station D physical teardown unit.
 */
export const TEARDOWN_LAYERS: readonly TeardownLayerSpec[] = [
  {
    id: "motherboard",
    layerNumber: "L1",
    hardwarePart: "Motherboard",
    discipline: "Software Engineering",
    accentColor: "#94A3B8",
    summary:
      "Full-stack systems architecture, deterministic state, type-safe APIs, and cross-platform delivery.",
    skills: ["Next.js", "TypeScript", "React Native", "Node.js", "C++", "Linux"],
    projects: ["SANCTUARY", "SAKSHAM", "SILICON BENCH"],
  },
  {
    id: "network",
    layerNumber: "L2",
    hardwarePart: "Network Controller",
    discipline: "LLM Systems & APIs",
    accentColor: "#38BDF8",
    summary:
      "Latency- and cost-aware semantic request routing, vector cache indexing, and structured agent pipelines.",
    skills: [
      "Semantic Routing",
      "FAISS",
      "RAG Pipelines",
      "FastAPI",
      "LLM Proxies",
      "Tool Agents",
    ],
    projects: ["SPARC", "SANCTUARY"],
  },
  {
    id: "memory",
    layerNumber: "L3",
    hardwarePart: "Memory Module",
    discipline: "Data Engineering",
    accentColor: "#A78BFA",
    summary:
      "High-throughput geospatial preprocessing, array vectorization, signal alignment, and reproducible metrics.",
    skills: [
      "NumPy",
      "Pandas",
      "SciPy",
      "Scikit-Image",
      "Matplotlib",
      "Vector Embeddings",
    ],
    projects: ["VYOM", "SPARC"],
  },
  {
    id: "graphics",
    layerNumber: "L4",
    hardwarePart: "Graphics Accelerator",
    discipline: "Computer Vision & Inference",
    accentColor: "#FBBF24",
    summary:
      "Real-time vision pipelines exported to ONNX and entropy-calibrated INT8 TensorRT runtimes.",
    skills: [
      "TensorRT (INT8)",
      "CUDA",
      "ONNX",
      "OpenCV",
      "SIFT / RANSAC",
      "Three.js / GLSL",
    ],
    projects: ["OPTIC", "VYOM"],
  },
  {
    id: "processor",
    layerNumber: "L5",
    hardwarePart: "Processor",
    discipline: "AI & Machine Learning",
    accentColor: "#34D399",
    summary:
      "Model training, multi-modal feature optimization, reinforcement learning foundations, and calibration.",
    skills: [
      "Python",
      "PyTorch",
      "Scikit-Learn",
      "Neural Networks",
      "Recommender Systems",
      "Reinforcement Learning",
    ],
    projects: ["VYOM", "OPTIC", "SPARC"],
  },
  {
    id: "enclosure",
    layerNumber: "L6",
    hardwarePart: "Outer Enclosure",
    discipline: "Product Development",
    accentColor: "#FF4D00",
    summary:
      "End-to-end engineering craft—turning complex inference engines into tactile, verified products.",
    skills: [
      "System Design",
      "Docker",
      "Git",
      "Benchmarking",
      "Interactive UX",
      "Reliability",
    ],
    projects: ["ALL BENCH SYSTEMS"],
  },
] as const;

export const CREDENTIAL_URL =
  "https://www.deeplearning.ai/certificates/670a656f-ff77-4d80-8c19-d05639e821dd?usp=sharing";

export const CONTACT_IDENTITY = {
  issuer: "SILICON BENCH",
  credential: "ENGINEERING ACCESS PASS",
  name: "Himanshu Tanwar",
  department: "AI SYSTEMS ENGINEERING",
  id: "HT-001",
  status: "AVAILABLE FOR COLLABORATION",
  location: "New Delhi, India",
  email: "hitanwar@hotmail.com",
  githubUrl: "https://github.com/tanwar21-code",
  githubHandle: "tanwar21-code",
  linkedinUrl: "https://www.linkedin.com/in/himanshu-tanwar-ai",
  linkedinHandle: "himanshu-tanwar-ai",
  instagramUrl: "https://www.instagram.com/hi_tanwar",
} as const;
