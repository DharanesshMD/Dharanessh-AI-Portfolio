import { streamChatWithFallback } from './model';
import { SYSTEM_PROMPT_CONTENT } from './prompt';
import { getContact } from './tools/getContact';
import { getExperience } from './tools/getExperience';
import { getPresentation } from './tools/getPresentation';
import { getProjects } from './tools/getProjects';
import { getResume } from './tools/getResume';
import { getSkills } from './tools/getSkills';
import { renderA2UI } from './tools/renderA2UI';
import {
  createCannedDataStreamResponse,
  detectPromptInjection,
  isAllowedOrigin,
  parseAndValidateChatBody,
  SAFE_INJECTION_REFUSAL,
} from '@/lib/chat-security';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const maxDuration = 30;

const PORTFOLIO_TOOLS = {
  getProjects,
  getPresentation,
  getExperience,
  getResume,
  getContact,
  getSkills,
  renderA2UI,
};

export async function POST(req: Request) {
  try {
    if (!isAllowedOrigin(req)) {
      return new Response(
        JSON.stringify({ error: 'Origin not permitted.' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const clientIp = getClientIp(req);
    const rate = checkRateLimit(clientIp);
    if (!rate.allowed) {
      return new Response(
        JSON.stringify({
          error: 'Too many requests. Please slow down and try again shortly.',
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': String(rate.retryAfterSeconds),
          },
        }
      );
    }

    const validation = await parseAndValidateChatBody(req);
    if (!validation.ok) {
      return new Response(JSON.stringify({ error: validation.error }), {
        status: validation.status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (detectPromptInjection(validation.latestUserText)) {
      console.warn('[CHAT-API] Blocked prompt injection attempt from:', clientIp);
      return createCannedDataStreamResponse(SAFE_INJECTION_REFUSAL);
    }

    return streamChatWithFallback({
      system: SYSTEM_PROMPT_CONTENT,
      messages: validation.messages,
      tools: PORTFOLIO_TOOLS,
      abortSignal: req.signal,
    });
  } catch (err) {
    console.error('[CHAT-API] Unhandled error:', err);
    return new Response(
      JSON.stringify({ error: 'Unable to process chat request right now.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
