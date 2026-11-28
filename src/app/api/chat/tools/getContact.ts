import { tool } from 'ai';
import { z } from 'zod';
import {
  buildPortfolioSectionSurface,
  summarizeA2uiToolForModel,
} from '@/lib/a2ui/protocol';

export const getContact = tool({
  description: 'This tool shows my contact information and links.',
  parameters: z.object({}),
  execute: async () =>
    buildPortfolioSectionSurface(
      'ContactCard',
      [
        {
          label: 'Download Resume',
          query: 'Can I see your resume?',
        },
        {
          label: 'Are you open to roles?',
          query: 'Are you looking for a job?',
        },
      ],
      'Here is my contact information above—feel free to reach out anytime!'
    ),
  experimental_toToolResultContent: summarizeA2uiToolForModel,
});
