import Image from 'next/image';
import { ChevronRight, Link } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

interface ProjectDetail {
  title: string;
  description: string;
  techStack: string[];
  date: string;
  links: { name: string; url: string }[];
  images: { src: string; alt: string }[];
}

const PROJECT_CONTENT: ProjectDetail[] = [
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

interface ProjectProps {
  title: string;
}

const ProjectContent = ({ project }: { project: ProjectProps }) => {
  const projectData = PROJECT_CONTENT.find((p) => p.title === project.title);

  if (!projectData) {
    return <div>Project details not available</div>;
  }

  return (
    <div className="space-y-10">
      {/* Header section with description */}
      <div className="rounded-3xl bg-[#F5F5F7] p-8 dark:bg-[#1D1D1F]">
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400">
            <span>{projectData.date}</span>
          </div>

          <p className="text-secondary-foreground font-sans text-base leading-relaxed md:text-lg">
            {projectData.description}
          </p>

          {/* Tech stack */}
          <div className="pt-4">
            <h3 className="mb-3 text-sm tracking-wide text-neutral-500 uppercase dark:text-neutral-400">
              Technologies
            </h3>
            <div className="flex flex-wrap gap-2">
              {projectData.techStack.map((tech, index) => (
                <span
                  key={index}
                  className="rounded-full bg-neutral-200 px-3 py-1 text-sm text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Links section */}
      {projectData.links && projectData.links.length > 0 && (
        <div className="mb-12">
          <div className="mb-4 flex items-center gap-2 px-6">
            <h3 className="text-sm tracking-wide text-neutral-500 dark:text-neutral-400">
              Links
            </h3>
            <Link className="text-muted-foreground w-4" />
          </div>
          <Separator className="my-4" />
          <div className="space-y-3">
            {projectData.links.map((link, index) => (
              <a
                key={index}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between rounded-xl bg-[#F5F5F7] p-4 transition-colors hover:bg-[#E5E5E7] dark:bg-neutral-800 dark:hover:bg-neutral-700"
              >
                <span className="font-light capitalize">{link.name}</span>
                <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Images gallery */}
      {projectData.images && projectData.images.length > 0 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4">
            {projectData.images.map((image, index) => (
              <div
                key={index}
                className="relative aspect-video overflow-hidden rounded-2xl"
              >
                <Image
                  src={image.src}
                  alt={image.alt}
                  fill
                  className="object-cover transition-transform"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const data = [
  {
    category: 'AI Dev Systems',
    title: 'Workspace Knowledge',
    src: '/wk-preview.png',
    content: <ProjectContent project={{ title: 'Workspace Knowledge' }} />,
  },
  {
    category: 'Autonomous AI Agent',
    title: 'Mobile Agent',
    src: '/ma-preview.png',
    content: <ProjectContent project={{ title: 'Mobile Agent' }} />,
  },
  {
    category: 'Autonomous ML Tuning',
    title: 'Auto-Augment Agent',
    src: '/aa-preview.png',
    content: <ProjectContent project={{ title: 'Auto-Augment Agent' }} />,
  },
  {
    category: 'AI Research RAG',
    title: 'ResearchPulse',
    src: '/rp-preview.png',
    content: <ProjectContent project={{ title: 'ResearchPulse' }} />,
  },
  {
    category: 'Local LLM + LoRA',
    title: 'Adaptive SLM',
    src: '/slm-preview.png',
    content: <ProjectContent project={{ title: 'Adaptive SLM' }} />,
  },
  {
    category: 'Production RAG',
    title: 'Financial RAG System',
    src: '/fr-preview.png',
    content: <ProjectContent project={{ title: 'Financial RAG System' }} />,
  },
  {
    category: 'Multi-Agent RAG',
    title: 'AI Research Assistant',
    src: '/researchpreview.png',
    content: <ProjectContent project={{ title: 'AI Research Assistant' }} />,
  },
  {
    category: 'Multimodal Voice AI',
    title: 'Telephony AI',
    src: '/telepreview.png',
    content: <ProjectContent project={{ title: 'Telephony AI' }} />,
  },
  {
    category: 'Healthcare ML',
    title: 'Anemia Curability Prediction',
    src: '/anepreview.png',
    content: (
      <ProjectContent project={{ title: 'Anemia Curability Prediction' }} />
    ),
  },
];
