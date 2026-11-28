import { tool } from 'ai';
import { z } from 'zod';
import {
  buildPortfolioSectionSurface,
  summarizeA2uiToolForModel,
} from '@/lib/a2ui/protocol';

export const getExperience = tool({
  description:
    'This tool returns the professional experience, education, and certifications of Dharanessh M D. Use it when asked "What is your experience? Where are you working right now?"',
  parameters: z.object({}),
  execute: async () =>
    buildPortfolioSectionSurface(
      'ExperienceTimeline',
      [
        {
          label: 'KronosX AI Labs deep-dive',
          query: 'What are you building at KronosX AI Labs?',
        },
        {
          label: 'Compare KronosX vs Fidelity',
          query: 'Compare your work at KronosX AI Labs and Fidelity Investments',
        },
        {
          label: 'View Skills',
          query: 'What are your skills?',
        },
      ],
      "Here is Dharanessh's AI/ML engineering experience, education, and certifications above—feel free to ask about KronosX AI Labs, Fidelity Investments, or any specific project!"
    ),
  experimental_toToolResultContent: summarizeA2uiToolForModel,
});
