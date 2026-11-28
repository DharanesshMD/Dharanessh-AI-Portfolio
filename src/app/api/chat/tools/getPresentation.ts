import { tool } from 'ai';
import { z } from 'zod';

export const getPresentation = tool({
  description:
    'This tool returns a concise personal introduction of Dharanessh M D. It is used to answer the question "Who are you?" or "Tell me about yourself"',
  parameters: z.object({}),
  execute: async () => {
    return {
      presentation:
        "I'm Dharanessh M D (Dharun), an AI/ML Engineer and Founding AI Engineer at KronosX AI Labs in Bangalore. I architect multi-agent AI systems with LangGraph and LlamaIndex, build production RAG pipelines, and ship 0→1 AI-native products—after previously building scalable ML systems at Fidelity Investments and conversational AI interfaces at 21K School.",
    };
  },
});
