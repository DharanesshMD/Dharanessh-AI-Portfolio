import { tool } from 'ai';
import { z } from 'zod';
import {
  buildPortfolioSectionSurface,
  summarizeA2uiToolForModel,
} from '@/lib/a2ui/protocol';

export const bookMeeting = tool({
  description:
    'Renders the interactive Google Calendar slot-picker so visitors can check live availability and book a 30-minute Google Meet call directly with Dharanessh.',
  parameters: z.object({}),
  execute: async () =>
    buildPortfolioSectionSurface(
      'CalendarScheduler',
      [
        {
          label: 'View Contact Info',
          query: 'How can I contact you?',
        },
        {
          label: 'Download Resume',
          query: 'Can I see your resume?',
        },
        {
          label: 'Explore Projects',
          query: 'What projects have you built?',
        },
      ],
      'Opened the live Google Calendar scheduler so you can pick a 30-minute slot and receive a Google Meet invite.'
    ),
  experimental_toToolResultContent: summarizeA2uiToolForModel,
});
