import { tool } from 'ai';
import {
  compileDynamicA2uiSurface,
  RenderA2uiInputSchema,
  summarizeA2uiToolForModel,
} from '@/lib/a2ui/protocol';

export const renderA2UI = tool({
  description:
    'Renders a dynamic, structured A2UI surface (cards, metrics, bullet sections, skill badges, and interactive follow-up buttons) for rich answers like project deep-dives, comparisons, architecture breakdowns, certifications, or why-hire summaries.',
  parameters: RenderA2uiInputSchema,
  execute: async (input) => compileDynamicA2uiSurface(input),
  experimental_toToolResultContent: summarizeA2uiToolForModel,
});
