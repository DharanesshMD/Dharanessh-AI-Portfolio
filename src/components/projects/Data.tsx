import Image from 'next/image';
import { ChevronRight, Link } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { PORTFOLIO_PROJECTS as PROJECT_CONTENT } from '@/data/projects';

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
