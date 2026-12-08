export type BenchmarkRow = {
  precision: string;
  fps: string;
  vram: string;
  map: string;
  status: string;
};

export type FeatureGroup = {
  heading: string;
  items: readonly {
    title: string;
    detail: string;
  }[];
};

export type Project = {
  slug: "vyom" | "sparc" | "optic" | "sanctuary" | "saksham";
  number: string;
  title: string;
  subtitle: string;
  role: string;
  year: string;
  status: "COMPLETED" | "IN PROGRESS";
  featured?: boolean;
  githubUrl: string | null;
  liveUrl?: string | null;
  tags: readonly string[];
  summary: string;
  challenge: string;
  architecture: string;
  benchmarks?: readonly BenchmarkRow[];
  featureGroups?: readonly FeatureGroup[];
  learningFlow?: readonly string[];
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
    featured: true,
    githubUrl: "https://github.com/tanwar21-code/VYOM.git",
    liveUrl: null,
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
    featured: true,
    githubUrl: "https://github.com/tanwar21-code/sparc-proxy.git",
    liveUrl: null,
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
    featured: true,
    githubUrl: null,
    liveUrl: null,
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
  {
    slug: "sanctuary",
    number: "04",
    title: "SANCTUARY",
    subtitle: "Mental Health & Student Wellness Platform",
    role: "Full-Stack & AI Wellness Platform",
    year: "2026",
    status: "COMPLETED",
    featured: false,
    githubUrl: null,
    liveUrl: "https://sanctuary-wellness-seven.vercel.app",
    tags: [
      "Next.js",
      "TypeScript",
      "CSS Modules",
      "HuggingFace API",
      "DeepSeek / Ling-2.6-1T",
      "PostgreSQL",
      "Supabase / Neon",
      "Vercel",
    ],
    summary:
      "A calming, mobile-first mental health and wellness platform bridging students seeking emotional support with verified professional counsellors—combining a 24/7 empathetic AI companion, 30-day mood analytics, guided breathing, and live counsellor matching.",
    challenge:
      "Students facing acute stress or anxiety often encounter clinical, cold interfaces or long waits before connecting with counsellors, while counsellors lack a unified workflow to manage student requests, availability, and curated resources.",
    architecture:
      "Built with Next.js App Router, TypeScript, and pure CSS Modules/Variables (zero Tailwind reliance) using a soothing Sage, Olive, and Lavender glassmorphism system, staggered entrance animations, and native skeleton loading. Powered by HuggingFace Inference API (deepseek-ai / Ling-2.6-1T) for the 24/7 Sanctuary AI Companion and PostgreSQL (Supabase / Neon) for student mood journals, 30-day analytics, 4-7-8 breathing flows, counsellor request inboxes, schedule management, session tracking, and curated articles/YouTube libraries.",
    featureGroups: [
      {
        heading: "03 // For Students",
        items: [
          {
            title: "Sanctuary AI Companion",
            detail:
              "24/7 empathetic conversational support powered by HuggingFace Inference API (DeepSeek / Ling-2.6-1T).",
          },
          {
            title: "Interactive 30-Day Mood Tracker",
            detail:
              "PostgreSQL-backed emotional journaling with rolling 30-day trend analytics.",
          },
          {
            title: "4-7-8 Guided Breathing",
            detail:
              "Paced calming breathing exercises designed for acute stress and anxiety relief.",
          },
          {
            title: "Counsellor Matching & Resource Library",
            detail:
              "Live matching with verified counsellors plus curated articles and YouTube wellness guides.",
          },
        ],
      },
      {
        heading: "04 // For Counsellors",
        items: [
          {
            title: "Request Inbox",
            detail:
              "Unified triage queue to review and accept incoming student support requests.",
          },
          {
            title: "Schedule Management",
            detail:
              "Real-time availability slots and appointment coordination synced in PostgreSQL.",
          },
          {
            title: "Session Tracking",
            detail:
              "Structured continuity tracking across student check-ins and follow-ups.",
          },
          {
            title: "Resource Curation",
            detail:
              "Publish vetted mental health articles and video guides directly to student feeds.",
          },
        ],
      },
    ],
  },
  {
    slug: "saksham",
    number: "05",
    title: "SAKSHAM",
    subtitle: "Digital Disaster Preparedness & Response Platform",
    role: "EdTech Systems & Institutional Readiness",
    year: "2026",
    status: "COMPLETED",
    featured: false,
    githubUrl: null,
    liveUrl: "https://sakshamcobuild.vercel.app/",
    tags: [
      "Disaster Preparedness",
      "Interactive Simulations",
      "Readiness Scoring",
      "Scenario Assessment",
      "Full-Stack Web",
    ],
    summary:
      "Learn. Practice. Measure. Respond. A digital disaster preparedness and response platform for schools and colleges that transforms passive safety awareness into active, measurable institutional readiness.",
    challenge:
      "Disaster preparedness in educational institutions typically relies on theoretical learning, occasional drills, scattered emergency information, and little to no performance measurement—leaving a gap between knowing what to do and actually being prepared.",
    architecture:
      "Unifies interactive disaster-learning modules (Earthquakes, Floods, Fire Emergencies), realistic emergency scenario practice, quick assessments, and an automated SAKSHAM Readiness Score inside a dedicated Student Dashboard. Each hazard follows a structured progression: What happens? → BEFORE → DURING → AFTER → Do's & Don'ts → Quick Assessment, identifying weak areas and providing instant emergency resources.",
    learningFlow: [
      "What happens?",
      "BEFORE",
      "DURING",
      "AFTER",
      "Do's & Don'ts",
      "Quick Assessment",
    ],
    featureGroups: [
      {
        heading: "03 // Student Dashboard",
        items: [
          {
            title: "SAKSHAM Readiness Score",
            detail:
              "Automated readiness scoring quantifying institutional and individual preparedness.",
          },
          {
            title: "Progress Tracking & Quizzes",
            detail:
              "Module completion metrics paired with timed quick assessments.",
          },
          {
            title: "Scenario Practice & Insights",
            detail:
              "Decision-tree emergency simulations pinpointing weak response areas.",
          },
          {
            title: "Emergency Resources",
            detail:
              "Centralized, instant-access safety checklists and institutional protocols.",
          },
        ],
      },
      {
        heading: "04 // Interactive Hazard Modules",
        items: [
          {
            title: "Earthquakes",
            detail:
              "Drop-Cover-Hold structural response and post-tremor evacuation checks.",
          },
          {
            title: "Floods",
            detail:
              "Water-level escalation, electrical isolation, and high-ground routing.",
          },
          {
            title: "Fire Emergencies",
            detail:
              "PASS extinguisher workflow, smoke-floor navigation, and assembly accountability.",
          },
        ],
      },
    ],
  },
];

export function getProjectBySlug(slug: string): Project | undefined {
  return PROJECTS.find((project) => project.slug === slug);
}
