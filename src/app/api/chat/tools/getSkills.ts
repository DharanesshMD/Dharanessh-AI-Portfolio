import { tool } from 'ai';
import { z } from 'zod';
import {
  buildPortfolioSectionSurface,
  summarizeA2uiToolForModel,
} from '@/lib/a2ui/protocol';

export const getSkills = tool({
  description: 'This tool shows a list of my AI/ML and engineering skills.',
  parameters: z.object({}),
  execute: async () =>
    buildPortfolioSectionSurface(
      'SkillsGrid',
      [
        {
          label: 'See projects using these skills',
          query: 'What projects have you built?',
        },
        {
          label: 'Why hire Dharanessh?',
          query: 'Why should we hire you as an AI/ML Engineer?',
        },
      ],
      'You can see all my AI/ML skills and certifications above.'
    ),
  experimental_toToolResultContent: summarizeA2uiToolForModel,
});
