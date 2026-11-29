import { streamChatWithFallback } from './model';
import { SYSTEM_PROMPT_CONTENT } from './prompt';
import { bookMeeting } from './tools/bookMeeting';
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
import {
  acquireConcurrencySlot,
  checkRateLimit,
  getClientIp,
} from '@/lib/rate-limit';

export const maxDuration = 30;

const PORTFOLIO_TOOLS = {
  getProjects,
  getPresentation,
  getExperience,
  getResume,
  getContact,
  getSkills,
  bookMeeting,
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
    const slot = acquireConcurrencySlot(clientIp);
    if (!slot.allowed) {
      return new Response(
        JSON.stringify({
          error: `A response is already in progress. Please wait ${slot.retryAfterSeconds}s before sending another request.`,
          code: 'CONCURRENT_REQUEST',
          retryAfterSeconds: slot.retryAfterSeconds,
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': String(slot.retryAfterSeconds),
          },
        }
      );
    }

    const rate = checkRateLimit(clientIp);
    if (!rate.allowed) {
      slot.release();
      const waitMsg =
        rate.reason === 'short_burst'
          ? `Slow down a moment — please wait ${rate.retryAfterSeconds}s before trying another option.`
          : `Too many requests. Please wait ${rate.retryAfterSeconds}s and try again.`;
      return new Response(
        JSON.stringify({
          error: waitMsg,
          code: rate.reason ?? 'RATE_LIMITED',
          retryAfterSeconds: rate.retryAfterSeconds,
        }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            'Retry-After': String(rate.retryAfterSeconds),
            'X-RateLimit-Limit': String(rate.limit),
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': String(rate.resetEpochSeconds),
          },
        }
      );
    }

    req.signal.addEventListener('abort', slot.release, { once: true });

    try {
      const validation = await parseAndValidateChatBody(req);
      if (!validation.ok) {
        slot.release();
        return new Response(JSON.stringify({ error: validation.error }), {
          status: validation.status,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      if (detectPromptInjection(validation.latestUserText)) {
        slot.release();
        console.warn(
          '[CHAT-API] Blocked prompt injection attempt from:',
          clientIp
        );
        return createCannedDataStreamResponse(SAFE_INJECTION_REFUSAL);
      }

      return streamChatWithFallback({
        system: SYSTEM_PROMPT_CONTENT,
        messages: validation.messages,
        tools: PORTFOLIO_TOOLS,
        fallbackQuery: validation.latestUserText,
        abortSignal: req.signal,
        onComplete: slot.release,
      });
    } catch (innerErr) {
      slot.release();
      throw innerErr;
    }
  } catch (err) {
    console.error('[CHAT-API] Unhandled error:', err);
    return new Response(
      JSON.stringify({ error: 'Unable to process chat request right now.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
