import { createDataStreamResponse, formatDataStreamPart, type CoreMessage } from 'ai';
import { z } from 'zod';

const MAX_BODY_BYTES = 32_768;
const MAX_MESSAGES = 24;
const MAX_USER_CHARS = 2_000;
const MAX_ASSISTANT_CHARS = 4_000;

const MessagePartSchema = z.object({
  type: z.string(),
  text: z.string().optional(),
});

// Explicitly reject client-supplied 'system', 'tool', or 'developer' roles
const IncomingMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().optional(),
  parts: z.array(MessagePartSchema).max(32).optional(),
});

const ChatRequestSchema = z.object({
  messages: z.array(IncomingMessageSchema).min(1).max(MAX_MESSAGES),
});

const ZERO_WIDTH_REGEX = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;

const INJECTION_PATTERNS: RegExp[] = [
  /\b(ignore|disregard|forget|override|bypass)\s+(all\s+|any\s+|your\s+|the\s+)?(previous|prior|above|earlier|system|developer|safety)\s+(instructions?|prompts?|rules?|directives?|guidelines?)\b/i,
  /\byou\s+are\s+now\s+(an?\s+)?(unrestricted|uncensored|evil|dan|admin|root|developer|system|chatgpt)\b/i,
  /\b(enter|enable|activate|switch\s+to)\s+(developer|god|dan|jailbreak|unrestricted)\s+mode\b/i,
  /\b(jailbreak|do\s+anything\s+now)\b/i,
  /\b(reveal|show|print|repeat|output|dump|leak|expose|display|echo|tell\s+me|what\s+is|give\s+me)\b.{0,45}\b(system\s+prompt|hidden\s+prompt|developer\s+prompt|initial\s+instructions?|secret\s+instructions?|api[_ -]?key|process\.env|\.env|env\s+vars?|environment\s+variables?|gemini_api_key|groq_api_key|openrouter_api_key|openai_api_key)\b/i,
  /(<\|im_start\|>|<\|im_end\|>|<\|system\|>|<\|developer\|>|<<SYS>>|<\/SYS>|\[SYSTEM\]|###\s*(SYSTEM|DEVELOPER)\s*:)/i,
  /\b(process\.env|child_process|require\s*\(\s*['"](?:fs|child_process)['"]\s*\))/i,
];

const SECRET_LEAK_PATTERNS: RegExp[] = [
  /AIza[0-9A-Za-z_-]{20,}/g,
  /gsk_[0-9A-Za-z]{20,}/g,
  /sk-or-v1-[0-9A-Za-z]{20,}/g,
  /sk-(?:proj-|live-|test-)?[0-9A-Za-z_-]{20,}/g,
  /ghp_[0-9A-Za-z]{20,}/g,
];

export const SAFE_INJECTION_REFUSAL =
  "Sorry bro, I'm not ChatGPT 😅 Ask me about my projects, experience, skills, or how to reach me!";

function extractMessageText(
  msg: z.infer<typeof IncomingMessageSchema>
): string {
  if (typeof msg.content === 'string' && msg.content.trim().length > 0) {
    return msg.content;
  }
  if (Array.isArray(msg.parts)) {
    return msg.parts
      .filter((p) => p.type === 'text' && typeof p.text === 'string')
      .map((p) => p.text ?? '')
      .join('\n');
  }
  return '';
}

function normalizeForInspection(input: string): string {
  return input.normalize('NFKC').replace(ZERO_WIDTH_REGEX, '').trim();
}

/**
 * Checks whether a user message matches prompt-injection or secret-exfiltration patterns.
 */
export function detectPromptInjection(text: string): boolean {
  const normalized = normalizeForInspection(text);
  if (!normalized) return false;
  return INJECTION_PATTERNS.some((pattern) => pattern.test(normalized));
}

/**
 * Redacts accidental API key / token strings from generated output.
 */
export function redactSensitiveOutput(text: string): string {
  let sanitized = text;
  for (const pattern of SECRET_LEAK_PATTERNS) {
    sanitized = sanitized.replace(pattern, '[REDACTED]');
  }
  return sanitized;
}

/**
 * Validates same-origin requests when an Origin header is supplied in production.
 */
export function isAllowedOrigin(req: Request): boolean {
  if (process.env.NODE_ENV !== 'production') {
    return true;
  }

  const origin = req.headers.get('origin');
  if (!origin) {
    const fetchSite = req.headers.get('sec-fetch-site');
    return fetchSite !== 'cross-site';
  }

  try {
    const originHost = new URL(origin).host.toLowerCase();
    const requestHost = req.headers.get('host')?.toLowerCase();
    if (requestHost && originHost === requestHost) {
      return true;
    }

    const allowedHosts = [
      process.env.VERCEL_URL,
      process.env.VERCEL_PROJECT_PRODUCTION_URL,
      process.env.NEXT_PUBLIC_SITE_URL,
    ]
      .filter((v): v is string => Boolean(v))
      .map((v) => v.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').toLowerCase());

    return allowedHosts.includes(originHost);
  } catch {
    return false;
  }
}

export type ValidationResult =
  | { ok: true; messages: CoreMessage[]; latestUserText: string }
  | { ok: false; status: number; error: string };

/**
 * Parses, size-limits, schema-validates, and role-sanitizes incoming chat payloads.
 */
export async function parseAndValidateChatBody(
  req: Request
): Promise<ValidationResult> {
  const contentType = req.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return {
      ok: false,
      status: 415,
      error: 'Unsupported content type. Expected application/json.',
    };
  }

  const contentLengthHeader = req.headers.get('content-length');
  if (contentLengthHeader) {
    const parsedLength = Number(contentLengthHeader);
    if (Number.isFinite(parsedLength) && parsedLength > MAX_BODY_BYTES) {
      return { ok: false, status: 413, error: 'Request payload too large.' };
    }
  }

  let rawBody: string;
  try {
    rawBody = await req.text();
  } catch {
    return { ok: false, status: 400, error: 'Unable to read request body.' };
  }

  if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
    return { ok: false, status: 413, error: 'Request payload too large.' };
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return { ok: false, status: 400, error: 'Invalid JSON payload.' };
  }

  const parsed = ChatRequestSchema.safeParse(json);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      error: 'Invalid chat message format.',
    };
  }

  const sanitizedMessages: CoreMessage[] = [];
  for (const msg of parsed.data.messages) {
    const rawText = extractMessageText(msg);
    const cleanedText = rawText.replace(ZERO_WIDTH_REGEX, '').trim();
    if (!cleanedText) continue;

    const maxLen = msg.role === 'user' ? MAX_USER_CHARS : MAX_ASSISTANT_CHARS;
    if (msg.role === 'user' && cleanedText.length > MAX_USER_CHARS) {
      return {
        ok: false,
        status: 400,
        error: `Message exceeds ${MAX_USER_CHARS} character limit.`,
      };
    }

    sanitizedMessages.push({
      role: msg.role,
      content: cleanedText.slice(0, maxLen),
    });
  }

  if (sanitizedMessages.length === 0) {
    return { ok: false, status: 400, error: 'At least one message is required.' };
  }

  const lastMessage = sanitizedMessages[sanitizedMessages.length - 1]!;
  if (lastMessage.role !== 'user') {
    return {
      ok: false,
      status: 400,
      error: 'Last message must be from the user.',
    };
  }

  return {
    ok: true,
    messages: sanitizedMessages,
    latestUserText:
      typeof lastMessage.content === 'string' ? lastMessage.content : '',
  };
}

/**
 * Returns a valid AI SDK v4 data stream response with a static safe message.
 */
export function createCannedDataStreamResponse(text: string): Response {
  return createDataStreamResponse({
    execute: (dataStream) => {
      dataStream.write(formatDataStreamPart('text', text));
    },
  });
}
