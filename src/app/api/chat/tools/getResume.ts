import { tool } from 'ai';
import { z } from 'zod';
import {
  buildPortfolioSectionSurface,
  summarizeA2uiToolForModel,
} from '@/lib/a2ui/protocol';

export const getResume = tool({
  description: 'This tool shows my downloadable resume.',
  parameters: z.object({}),
  execute: async () =>
    buildPortfolioSectionSurface(
      'ResumeCard',
      [
        {
          label: 'How can I reach you?',
          query: 'How can I contact you?',
        },
        {
          label: 'View Experience',
          query: 'What is your experience?',
        },
      ],
      'You can download my resume by clicking the card above.'
    ),
  experimental_toToolResultContent: summarizeA2uiToolForModel,
});
