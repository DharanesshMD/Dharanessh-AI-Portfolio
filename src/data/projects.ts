export interface ProjectDetail {
  title: string;
  description: string;
  techStack: string[];
  date: string;
  links: { name: string; url: string }[];
  images: { src: string; alt: string }[];
}

export const PORTFOLIO_PROJECTS: ProjectDetail[] = [
  {
    title: 'Workspace Knowledge',
    description:
      'Open-source, on-prem, privacy-first shared knowledge system for AI-assisted development teams. Connects reviewed development summaries to product boundaries, code revisions, and confirmed contributors via MCP so coding agents and engineers understand why code exists before changing it.',
    techStack: [
      'Rust',
      'TypeScript',
      'MCP (Model Context Protocol)',
      'SQLite',
      'Docker',
      'AI Coding Agents',
    ],
    date: '2026',
    links: [
      {
        name: 'GitHub',
        url: 'https://github.com/DharanesshMD/workspace-knowledge',
      },
    ],
    images: [
      {
        src: '/wk-cover.png',
        alt: 'Workspace Knowledge overview',
      },
      {
        src: '/wk-desktop.png',
        alt: 'Team context portal',
      },
    ],
  },
  {
    title: 'Mobile Agent',
    description:
      'Autonomous multi-phone Android AI assistant built for the Meta Global AI Developer Hackathon (872 passing tests). Selects capable devices, routes across multimodal models, self-heals when actions fail, and protects user safety with line-level approval and replayable verification.',
    techStack: [
      'Python',
      'Kotlin',
      'Android',
      'Multi-Agent Systems',
      'ADB Automation',
      'Docker',
    ],
    date: '2026',
    links: [
      {
        name: 'GitHub',
        url: 'https://github.com/DharanesshMD/mobile-agent',
      },
    ],
    images: [
      {
        src: '/ma-banner.jpg',
        alt: 'Mobile Agent multi-device architecture',
      },
      {
        src: '/ma-bench.jpg',
        alt: 'Two phones benchmark run',
      },
      {
        src: '/ma-chat.jpg',
        alt: 'Mobile Agent chat interface',
      },
    ],
  },
  {
    title: 'Auto-Augment Agent',
    description:
      'Autonomous LLM-powered data augmentation and hyperparameter tuning agent for ML models. Proposes schema-validated YAML configs, runs single-GPU training trials across NLP and vision tasks, tracks experiments with MLflow/W&B, and auto-commits accepted improvements with SQLite provenance.',
    techStack: [
      'Python',
      'PyTorch',
      'LangGraph',
      'LLMs',
      'MLflow',
      'Weights & Biases',
      'Docker',
    ],
    date: '2026',
    links: [
      {
        name: 'GitHub',
        url: 'https://github.com/DharanesshMD/auto-augment-agent',
      },
    ],
    images: [],
  },
  {
    title: 'ResearchPulse',
    description:
      'Production-grade, open-source multi-source AI research intelligence and RAG synthesis platform. Continuously ingests ArXiv papers, GitHub repositories, news feeds, and Reddit discussions with proxy/session resilience, semantic chunking, vector embeddings, LLM summarization, and a FastAPI + RAG search dashboard.',
    techStack: [
      'Python',
      'FastAPI',
      'RAG Pipelines',
      'Vector Embeddings',
      'LLMs',
      'SQLAlchemy',
      'Docker',
    ],
    date: '2026',
    links: [
      {
        name: 'GitHub',
        url: 'https://github.com/DharanesshMD/researchpulse',
      },
    ],
    images: [],
  },
  {
    title: 'Adaptive SLM',
    description:
      'Locally hosted adaptive chatbot powered by SmolLM-135M-Instruct with ChromaDB RAG memory, multi-modal file ingestion (PDF, DOCX, OCR, audio, video), and background LoRA fine-tuning. Hardened with Elastic Weight Consolidation (EWC), perplexity guards, and checkpoint rollback to prevent catastrophic forgetting.',
    techStack: [
      'Python',
      'PyTorch',
      'Hugging Face',
      'LoRA Fine-Tuning',
      'ChromaDB',
      'RAG',
    ],
    date: '2026',
    links: [
      {
        name: 'GitHub',
        url: 'https://github.com/DharanesshMD/adaptive-slm',
      },
    ],
    images: [],
  },
  {
    title: 'Financial RAG System',
    description:
      'Low-latency Retrieval-Augmented Generation system tailored for financial queries with sub-200ms P99 latency. Combines query classification, hot/cold data separation (Redis in-memory indexes + BM25/vector cold path), hybrid reranking, token budget controls, and freshness-aware citations.',
    techStack: [
      'Python',
      'FastAPI',
      'Hybrid RAG',
      'BM25 + Vector DB',
      'Redis',
      'LLMs',
    ],
    date: '2026',
    links: [
      {
        name: 'GitHub',
        url: 'https://github.com/DharanesshMD/fintech-rag',
      },
    ],
    images: [],
  },
  {
    title: 'AI Research Assistant',
    description:
      'Multi-agent AI research assistant orchestrating web discovery, source synthesis, and follow-up Q&A. Combines a LangGraph state machine with FastAPI, Tavily Search, and a Streamlit frontend for structured research workflows.',
    techStack: [
      'Python',
      'LangGraph',
      'FastAPI',
      'Tavily Search',
      'Streamlit',
      'LLMs',
    ],
    date: '2025',
    links: [
      {
        name: 'GitHub',
        url: 'https://github.com/DharanesshMD/AI-Research-Assistant',
      },
    ],
    images: [
      {
        src: '/research1.png',
        alt: 'Start API',
      },
      {
        src: '/research2.png',
        alt: 'Start frontend',
      },
      {
        src: '/research3.png',
        alt: 'Research output',
      },
    ],
  },
  {
    title: 'Telephony AI',
    description:
      'Real-time multimodal voice and vision AI assistant powered by Google Gemini Live streaming. Supports natural bidirectional audio conversations, live screen sharing, and camera context over low-latency WebSockets and AsyncIO.',
    techStack: [
      'Python',
      'Google Gemini API',
      'WebSockets',
      'AsyncIO',
      'OpenCV',
      'PyAudio',
    ],
    date: '2025',
    links: [
      {
        name: 'GitHub',
        url: 'https://github.com/DharanesshMD/Telephony-AI',
      },
    ],
    images: [
      {
        src: '/tele1.png',
        alt: 'Voice model',
      },
      {
        src: '/tele2.png',
        alt: 'Initial commands',
      },
      {
        src: '/tele3.png',
        alt: 'Audio routing',
      },
      {
        src: '/tele4.png',
        alt: 'List audio devices',
      },
      {
        src: '/tele5.png',
        alt: 'Final command and result',
      },
      {
        src: '/tele6.png',
        alt: 'Telephony AI interface',
      },
    ],
  },
  {
    title: 'Anemia Curability Prediction',
    description:
      'End-to-end healthcare machine learning pipeline for medical data simulation, preprocessing, model training, and curability prediction. Achieves 85%+ predictive accuracy using scikit-learn ensembles with an interactive evaluation interface.',
    techStack: [
      'Python',
      'scikit-learn',
      'Pandas',
      'NumPy',
      'Matplotlib',
      'Joblib',
    ],
    date: '2022',
    links: [
      {
        name: 'GitHub',
        url: 'https://github.com/DharanesshMD/Curability-Prediction-Models-For-Anemia-Using-Machine-Learning',
      },
    ],
    images: [
      {
        src: '/ane1.png',
        alt: 'Dataset',
      },
      {
        src: '/ane2.png',
        alt: 'Supervised ML models',
      },
      {
        src: '/ane3.png',
        alt: 'Result',
      },
      {
        src: '/ane4.png',
        alt: 'Outcome',
      },
    ],
  },
];

/**
 * Serializes canonical portfolio project metadata into grounded prompt text
 * so the LLM never needs to guess project details, tech stacks, or metrics.
 */
export function formatProjectsForSystemPrompt(): string {
  return PORTFOLIO_PROJECTS.map((p) => {
    const repoUrl = p.links[0]?.url ?? 'https://github.com/DharanesshMD';
    return `- **${p.title}** (${p.date}) | Repo: ${repoUrl}\n  Description: ${p.description}\n  Tech Stack: ${p.techStack.join(', ')}`;
  }).join('\n');
}
