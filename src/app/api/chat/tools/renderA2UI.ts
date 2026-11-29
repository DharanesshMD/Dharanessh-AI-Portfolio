import { tool } from 'ai';
import {
  compileDynamicA2uiSurface,
  RenderA2uiInputSchema,
  summarizeA2uiToolForModel,
} from '@/lib/a2ui/protocol';

export const renderA2UI = tool({
  description:
    'Renders a dynamic, structured A2UI surface (cards, bullet sections, skill badges, optional verified stat cards, and interactive follow-up buttons) for rich answers like project deep-dives, comparisons, architecture breakdowns, certifications, or why-hire summaries. STRICT RULE: include only verified facts from the portfolio context; never invent GitHub stars, latencies, QPS, or test counts.',
  parameters: RenderA2uiInputSchema,
  execute: async (input) => compileDynamicA2uiSurface(input),
  experimental_toToolResultContent: summarizeA2uiToolForModel,
});
