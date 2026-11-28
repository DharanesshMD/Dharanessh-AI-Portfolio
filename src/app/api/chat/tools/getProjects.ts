import { tool } from 'ai';
import { z } from 'zod';
import {
  buildPortfolioSectionSurface,
  summarizeA2uiToolForModel,
} from '@/lib/a2ui/protocol';

export const getProjects = tool({
  description:
    'This tool shows a curated list of AI/ML projects built by Dharanessh.',
  parameters: z.object({}),
  execute: async () =>
    buildPortfolioSectionSurface(
      'ProjectShowcase',
      [
        {
          label: 'Deep-dive Workspace Knowledge',
          query: 'Explain Workspace Knowledge and its MCP architecture',
        },
        {
          label: 'How Mobile Agent works',
          query: 'Tell me about Mobile Agent and how it self-heals',
        },
        {
          label: 'Auto-Augment & ResearchPulse',
          query: 'Explain Auto-Augment Agent and ResearchPulse',
        },
      ],
      'Here are my featured AI/ML projects above—click any card for tech stack details and GitHub links, or ask me about any of them!'
    ),
  experimental_toToolResultContent: summarizeA2uiToolForModel,
});
