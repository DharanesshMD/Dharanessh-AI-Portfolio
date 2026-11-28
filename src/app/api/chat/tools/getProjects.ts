import { tool } from 'ai';
import { z } from 'zod';

export const getProjects = tool({
  description: 'This tool shows a curated list of AI/ML projects built by Dharanessh.',
  parameters: z.object({}),
  execute: async () => {
    return 'Here are my featured AI/ML projects above—click any card for tech stack details and GitHub links, or ask me about any of them!';
  },
});
