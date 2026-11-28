import { tool } from 'ai';
import { z } from 'zod';

export const getExperience = tool({
  description:
    'This tool returns the professional experience, education, and certifications of Dharanessh M D. Use it when asked "What is your experience? Where are you working right now?"',
  parameters: z.object({}),
  execute: async () => {
    return "Here is Dharanessh's AI/ML engineering experience, education, and certifications above—feel free to ask about KronosX AI Labs, Fidelity Investments, or any specific project!";
  },
});
