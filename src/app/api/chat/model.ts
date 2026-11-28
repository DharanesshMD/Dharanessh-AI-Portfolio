import { createOpenAI } from '@ai-sdk/openai';
import {
  createDataStreamResponse,
  formatDataStreamPart,
  streamText,
  type CoreMessage,
  type LanguageModelV1,
  type ToolSet,
} from 'ai';
import { redactSensitiveOutput } from '@/lib/chat-security';

export interface ModelCandidate {
  id: string;
  model: LanguageModelV1;
}

/**
 * Resolves ordered free-tier model candidates verified against free-llm-api-router
 * without Gemini API billing exposure:
 * 1) Groq openai/gpt-oss-120b (primary)
 * 2) Groq openai/gpt-oss-20b (fast fallback)
 * 3) OpenRouter nvidia/nemotron-3.5-lightning:free (cross-provider :free fallback)
 */
export function getModelCandidates(): ModelCandidate[] {
  const candidates: ModelCandidate[] = [];

  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    const groq = createOpenAI({
      baseURL: 'https://api.groq.com/openai/v1',
      apiKey: groqKey,
      compatibility: 'compatible',
    });
    candidates.push(
      { id: 'groq:openai/gpt-oss-120b', model: groq('openai/gpt-oss-120b') },
      { id: 'groq:openai/gpt-oss-20b', model: groq('openai/gpt-oss-20b') }
    );
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openRouterKey) {
    const openrouter = createOpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: openRouterKey,
      compatibility: 'compatible',
      headers: {
        'HTTP-Referer': 'https://dharanessh-ai-portfolio.vercel.app',
        'X-Title': 'Dharanessh AI Portfolio',
      },
    });
    candidates.push({
      id: 'openrouter:nvidia/nemotron-3.5-lightning:free',
      model: openrouter('nvidia/nemotron-3.5-lightning:free'),
    });
  }

  return candidates;
}

interface StreamChatOptions<TOOLS extends ToolSet> {
  system: string;
  messages: CoreMessage[];
  tools: TOOLS;
  abortSignal?: AbortSignal;
  onComplete?: () => void;
}

/**
 * Streams a chat response using the ordered model fallback chain.
 * If a provider errors before emitting any content or tool call, seamlessly
 * retries with the next configured model candidate.
 */
export function streamChatWithFallback<TOOLS extends ToolSet>(
  options: StreamChatOptions<TOOLS>
): Response {
  const candidates = getModelCandidates();
  if (candidates.length === 0) {
    options.onComplete?.();
    return new Response(
      JSON.stringify({
        error: 'Chat service is temporarily unconfigured.',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  let sawRateLimit = false;

  return createDataStreamResponse({
    execute: async (dataStream) => {
      try {
        for (let i = 0; i < candidates.length; i++) {
          const candidate = candidates[i]!;
          let committed = false;
          let hasToolResult = false;
          let pendingStepStart: string | null = null;
          let failedBeforeCommit = false;

          try {
            const result = streamText({
              model: candidate.model,
              system: options.system,
              messages: options.messages,
              tools: options.tools,
              toolCallStreaming: true,
              maxSteps: 2,
              maxTokens: 2500,
              temperature: 0.6,
              abortSignal: options.abortSignal,
            });

            for await (const part of result.fullStream) {
              if (part.type === 'step-start') {
                if (!committed) {
                  pendingStepStart = part.messageId;
                } else {
                  dataStream.write(
                    formatDataStreamPart('start_step', {
                      messageId: part.messageId,
                    })
                  );
                }
                continue;
              }

              if (part.type === 'error') {
                const errText = String(part.error ?? '').toLowerCase();
                if (
                  errText.includes('429') ||
                  errText.includes('rate') ||
                  errText.includes('quota')
                ) {
                  sawRateLimit = true;
                }
                console.error(
                  `[CHAT-API] Model ${candidate.id} stream error:`,
                  part.error
                );
                if (!committed) {
                  failedBeforeCommit = true;
                  break;
                }
                if (hasToolResult) {
                  dataStream.write(
                    formatDataStreamPart('finish_message', {
                      finishReason: 'stop',
                    })
                  );
                  return;
                }
                dataStream.write(
                  formatDataStreamPart(
                    'error',
                    'Something went wrong while generating a reply. Please try again.'
                  )
                );
                return;
              }

              if (!committed) {
                committed = true;
                if (pendingStepStart) {
                  dataStream.write(
                    formatDataStreamPart('start_step', {
                      messageId: pendingStepStart,
                    })
                  );
                  pendingStepStart = null;
                }
              }

              switch (part.type) {
                case 'text-delta':
                  dataStream.write(
                    formatDataStreamPart(
                      'text',
                      redactSensitiveOutput(
                        part.textDelta.replace(/\{\{a2ui:[^}]+\}\}/gi, '')
                      )
                    )
                  );
                  break;
                case 'tool-call-streaming-start':
                  dataStream.write(
                    formatDataStreamPart('tool_call_streaming_start', {
                      toolCallId: part.toolCallId,
                      toolName: part.toolName,
                    })
                  );
                  break;
                case 'tool-call-delta':
                  dataStream.write(
                    formatDataStreamPart('tool_call_delta', {
                      toolCallId: part.toolCallId,
                      argsTextDelta: part.argsTextDelta,
                    })
                  );
                  break;
                case 'tool-call':
                  dataStream.write(
                    formatDataStreamPart('tool_call', {
                      toolCallId: part.toolCallId,
                      toolName: part.toolName,
                      args: part.args,
                    })
                  );
                  break;
                case 'tool-result': {
                  hasToolResult = true;
                  const toolResultPart = part as {
                    type: 'tool-result';
                    toolCallId: string;
                    result: unknown;
                  };
                  dataStream.write(
                    formatDataStreamPart('tool_result', {
                      toolCallId: toolResultPart.toolCallId,
                      result: toolResultPart.result,
                    })
                  );
                  break;
                }
                case 'step-finish':
                  dataStream.write(
                    formatDataStreamPart('finish_step', {
                      finishReason: part.finishReason,
                      isContinued: part.isContinued,
                    })
                  );
                  break;
                case 'finish':
                  dataStream.write(
                    formatDataStreamPart('finish_message', {
                      finishReason: part.finishReason,
                    })
                  );
                  break;
                default:
                  break;
              }
            }

            if (committed) {
              return;
            }

            if (!failedBeforeCommit) {
              console.warn(
                `[CHAT-API] Model ${candidate.id} returned an empty stream.`
              );
            }
          } catch (err) {
            const errText = String(err ?? '').toLowerCase();
            if (
              errText.includes('429') ||
              errText.includes('rate') ||
              errText.includes('quota')
            ) {
              sawRateLimit = true;
            }
            console.error(`[CHAT-API] Model ${candidate.id} threw error:`, err);
            if (hasToolResult) {
              dataStream.write(
                formatDataStreamPart('finish_message', {
                  finishReason: 'stop',
                })
              );
              return;
            }
            if (committed) {
              dataStream.write(
                formatDataStreamPart(
                  'error',
                  'Stream interrupted. Please try again.'
                )
              );
              return;
            }
          }
        }

        dataStream.write(
          formatDataStreamPart(
            'error',
            sawRateLimit
              ? JSON.stringify({
                  error:
                    'AI providers are temporarily rate-limited. Please wait 10s and try again.',
                  retryAfterSeconds: 10,
                })
              : 'All AI providers are temporarily busy. Please try again in a moment.'
          )
        );
      } finally {
        options.onComplete?.();
      }
    },
    onError: () =>
      'Unable to process your request right now. Please try again.',
  });
}
