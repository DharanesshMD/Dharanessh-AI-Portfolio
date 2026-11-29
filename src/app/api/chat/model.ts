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
import {
  buildPortfolioSectionSurface,
  compileDynamicA2uiSurface,
  isA2uiToolResult,
} from '@/lib/a2ui/protocol';

const PRE_COMMIT_TIMEOUT_MS = 12_000;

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
  fallbackQuery?: string;
  abortSignal?: AbortSignal;
  onComplete?: () => void;
}

function selectDeterministicFallback(query: string): {
  toolName: string;
  args: Record<string, unknown>;
  result: { summary: string; a2uiMessages: unknown[] };
  reply: string;
} {
  const q = (query || '').toLowerCase();

  if (/\b(project|projects|built|working on|portfolio|repo|github)\b/.test(q)) {
    const result = buildPortfolioSectionSurface(
      'ProjectShowcase',
      [
        {
          label: 'Deep-dive Workspace Knowledge',
          query: 'Explain Workspace Knowledge and its MCP architecture',
        },
        {
          label: 'How Mobile Agent works',
          query: 'Tell me about Mobile Agent and how it self-heals',
        },
        {
          label: 'Auto-Augment & ResearchPulse',
          query: 'Explain Auto-Augment Agent and ResearchPulse',
        },
      ],
      'Here are my featured AI/ML projects above—click any card for tech stack details and GitHub links, or ask me about any of them!'
    );
    return {
      toolName: 'getProjects',
      args: {},
      result,
      reply:
        "Here are my featured AI/ML projects—click any card for stack details and GitHub links, or pick a follow-up to dive deeper!",
    };
  }

  if (
    /\b(experience|work|job|career|kronosx|fidelity|21k|education|certif)\b/.test(
      q
    )
  ) {
    const result = buildPortfolioSectionSurface(
      'ExperienceTimeline',
      [
        {
          label: 'KronosX AI Labs deep-dive',
          query: 'What are you building at KronosX AI Labs?',
        },
        {
          label: 'Compare KronosX vs Fidelity',
          query: 'Compare your work at KronosX AI Labs and Fidelity Investments',
        },
      ],
      "Here is Dharanessh's AI/ML engineering timeline and certifications."
    );
    return {
      toolName: 'getExperience',
      args: {},
      result,
      reply:
        "Here's my career timeline from Founding AI Engineer at KronosX AI Labs to Fidelity Investments. Want details on any role?",
    };
  }

  if (/\b(skill|skills|stack|tech|python|langgraph|llamaindex|framework)\b/.test(q)) {
    const result = buildPortfolioSectionSurface(
      'SkillsGrid',
      [
        {
          label: 'See projects using these skills',
          query: 'What projects have you built?',
        },
        {
          label: 'Why hire Dharanessh?',
          query: 'Why should we hire you as an AI/ML Engineer?',
        },
      ],
      'Core AI/ML engineering skills and stack.'
    );
    return {
      toolName: 'getSkills',
      args: {},
      result,
      reply:
        'Here is my core AI/ML & full-stack toolkit. Want to see how these show up in production projects?',
    };
  }

  if (/\b(resume|cv|download)\b/.test(q)) {
    const result = buildPortfolioSectionSurface(
      'ResumeCard',
      [
        { label: 'View Experience', query: 'What is your experience?' },
        { label: 'Contact Details', query: 'How can I contact you?' },
      ],
      'Downloadable resume for Dharanessh M D.'
    );
    return {
      toolName: 'getResume',
      args: {},
      result,
      reply: 'You can preview or download my resume right above!',
    };
  }

  if (
    /\b(book|schedule|slot|calendar|meeting|call|appointment|availability)\b/.test(
      q
    )
  ) {
    const result = buildPortfolioSectionSurface(
      'CalendarScheduler',
      [
        { label: 'View Contact Info', query: 'How can I contact you?' },
        { label: 'View Resume', query: 'Can I see your resume?' },
      ],
      'Opened live Google Calendar availability so you can book a 30-minute call.'
    );
    return {
      toolName: 'bookMeeting',
      args: {},
      result,
      reply:
        "Pick an open 30-minute slot above and I'll send a Google Calendar + Google Meet invite right to your inbox!",
    };
  }

  if (/\b(contact|reach|email|phone|linkedin|connect|hire)\b/.test(q)) {
    const result = buildPortfolioSectionSurface(
      'ContactCard',
      [
        { label: 'View Resume', query: 'Can I see your resume?' },
        { label: 'Featured Projects', query: 'What projects have you built?' },
      ],
      'Contact links and email for Dharanessh M D.'
    );
    return {
      toolName: 'getContact',
      args: {},
      result,
      reply:
        'Best way to reach me is via email or LinkedIn right above—always happy to chat about AI/ML roles!',
    };
  }

  if (/\b(who are you|about you|yourself|dharun|dharanessh|introduce)\b/.test(q)) {
    const result = buildPortfolioSectionSurface(
      'ProfileCard',
      [
        { label: 'View AI/ML Projects', query: 'What projects have you built?' },
        { label: 'Career Timeline', query: 'What is your experience?' },
      ],
      'Profile overview for Dharanessh M D.'
    );
    return {
      toolName: 'getPresentation',
      args: {},
      result,
      reply:
        "I'm Dharun—Founding AI Engineer at KronosX AI Labs building multi-agent systems and production RAG pipelines. What would you like to explore?",
    };
  }

  const result = compileDynamicA2uiSurface({
    title: 'Dharanessh M D — AI/ML Engineer',
    subtitle: 'Founding AI Engineer @ KronosX AI Labs • Ex-Fidelity Investments',
    metrics: [
      { label: 'Focus', value: 'Multi-Agent & RAG', detail: 'LangGraph, LlamaIndex, MCP' },
      { label: 'Production RAG', value: '<200ms P99', detail: 'Hybrid BM25 + Vector Search' },
    ],
    sections: [
      {
        heading: 'What I Build',
        body: 'End-to-end 0→1 agentic AI systems, low-latency retrieval pipelines, and full-stack AI apps using Python, FastAPI, Next.js, and TypeScript.',
        bullets: [
          'Workspace Knowledge — On-prem Rust + TypeScript + MCP knowledge system',
          'Mobile Agent — Autonomous multi-phone Android AI assistant',
          'Auto-Augment Agent — LangGraph data augmentation & hyperparameter tuning agent',
        ],
      },
    ],
    badges: ['LangGraph', 'LlamaIndex', 'RAG', 'PyTorch', 'FastAPI', 'Next.js'],
    followUps: [
      { label: 'View All Projects', query: 'What projects have you built?' },
      { label: 'Experience Timeline', query: 'What is your experience?' },
      { label: 'Core Skills', query: 'What are your skills?' },
    ],
  });
  return {
    toolName: 'renderA2UI',
    args: { title: 'Dharanessh M D — AI/ML Engineer' },
    result,
    reply:
      "Here's a quick overview of what I work on—pick any option above or ask about a specific project or role!",
  };
}

/**
 * Streams a chat response using the ordered model fallback chain.
 * Retries automatically if a provider errors, times out, or produces empty output,
 * and falls back to a deterministic A2UI portfolio card if all providers fail.
 */
export function streamChatWithFallback<TOOLS extends ToolSet>(
  options: StreamChatOptions<TOOLS>
): Response {
  const candidates = getModelCandidates();

  let sawRateLimit = false;

  return createDataStreamResponse({
    execute: async (dataStream) => {
      try {
        for (let i = 0; i < candidates.length; i++) {
          const candidate = candidates[i]!;
          let committed = false;
          let hasToolResult = false;
          let emittedTextChars = 0;
          let lastToolSummary = '';
          let pendingStepStart: string | null = null;
          let timedOut = false;

          const preCommitController = new AbortController();
          const onParentAbort = () => preCommitController.abort();
          options.abortSignal?.addEventListener('abort', onParentAbort, {
            once: true,
          });
          const timeoutId = setTimeout(() => {
            if (!committed) {
              timedOut = true;
              preCommitController.abort();
            }
          }, PRE_COMMIT_TIMEOUT_MS);

          const ensureCommitted = () => {
            if (committed) return;
            committed = true;
            clearTimeout(timeoutId);
            if (pendingStepStart) {
              dataStream.write(
                formatDataStreamPart('start_step', {
                  messageId: pendingStepStart,
                })
              );
              pendingStepStart = null;
            }
          };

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
              abortSignal: preCommitController.signal,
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
                  break;
                }
                if (hasToolResult && emittedTextChars === 0) {
                  dataStream.write(
                    formatDataStreamPart(
                      'text',
                      lastToolSummary ||
                        'Here is the interactive view above—ask a follow-up anytime!'
                    )
                  );
                }
                dataStream.write(
                  formatDataStreamPart('finish_message', {
                    finishReason: 'stop',
                  })
                );
                return;
              }

              switch (part.type) {
                case 'text-delta': {
                  const cleaned = redactSensitiveOutput(
                    part.textDelta.replace(/\{\{a2ui:[^}]+\}\}/gi, '')
                  );
                  if (!committed && cleaned.trim().length === 0) {
                    break;
                  }
                  ensureCommitted();
                  emittedTextChars += cleaned.trim().length;
                  dataStream.write(formatDataStreamPart('text', cleaned));
                  break;
                }
                case 'tool-call-streaming-start':
                  ensureCommitted();
                  dataStream.write(
                    formatDataStreamPart('tool_call_streaming_start', {
                      toolCallId: part.toolCallId,
                      toolName: part.toolName,
                    })
                  );
                  break;
                case 'tool-call-delta':
                  ensureCommitted();
                  dataStream.write(
                    formatDataStreamPart('tool_call_delta', {
                      toolCallId: part.toolCallId,
                      argsTextDelta: part.argsTextDelta,
                    })
                  );
                  break;
                case 'tool-call':
                  ensureCommitted();
                  dataStream.write(
                    formatDataStreamPart('tool_call', {
                      toolCallId: part.toolCallId,
                      toolName: part.toolName,
                      args: part.args,
                    })
                  );
                  break;
                case 'tool-result': {
                  ensureCommitted();
                  hasToolResult = true;
                  const toolResultPart = part as {
                    type: 'tool-result';
                    toolCallId: string;
                    result: unknown;
                  };
                  if (isA2uiToolResult(toolResultPart.result)) {
                    lastToolSummary = toolResultPart.result.summary;
                  }
                  dataStream.write(
                    formatDataStreamPart('tool_result', {
                      toolCallId: toolResultPart.toolCallId,
                      result: toolResultPart.result,
                    })
                  );
                  break;
                }
                case 'step-finish':
                  if (!committed) {
                    break;
                  }
                  dataStream.write(
                    formatDataStreamPart('finish_step', {
                      finishReason: part.finishReason,
                      isContinued: part.isContinued,
                    })
                  );
                  break;
                case 'finish':
                  if (!committed) {
                    break;
                  }
                  if (hasToolResult && emittedTextChars === 0) {
                    dataStream.write(
                      formatDataStreamPart(
                        'text',
                        lastToolSummary ||
                          'Here you go—click any card or follow-up to explore further!'
                      )
                    );
                  }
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

            if (committed && (emittedTextChars > 0 || hasToolResult)) {
              return;
            }

            console.warn(
              `[CHAT-API] Model ${candidate.id} produced no visible output; trying fallback.`
            );
          } catch (err) {
            const errText = String(err ?? '').toLowerCase();
            if (
              errText.includes('429') ||
              errText.includes('rate') ||
              errText.includes('quota')
            ) {
              sawRateLimit = true;
            }
            console.error(
              `[CHAT-API] Model ${candidate.id} ${timedOut ? 'timed out' : 'threw error'}:`,
              err
            );
            if (committed) {
              if (hasToolResult && emittedTextChars === 0) {
                dataStream.write(
                  formatDataStreamPart(
                    'text',
                    lastToolSummary ||
                      'Here is what I put together above—feel free to ask a follow-up!'
                  )
                );
              }
              dataStream.write(
                formatDataStreamPart('finish_message', {
                  finishReason: 'stop',
                })
              );
              return;
            }
          } finally {
            clearTimeout(timeoutId);
            options.abortSignal?.removeEventListener('abort', onParentAbort);
          }
        }

        if (options.abortSignal?.aborted) {
          return;
        }

        // Deterministic A2UI fallback guarantees a visible response even if all LLM providers fail
        console.warn(
          `[CHAT-API] All ${candidates.length} LLM candidates failed/empty${sawRateLimit ? ' (rate-limited)' : ''}; emitting deterministic portfolio fallback.`
        );
        const fallback = selectDeterministicFallback(options.fallbackQuery ?? '');
        const toolCallId = `fc_fallback_${Math.random().toString(36).slice(2, 10)}`;
        const messageId = `msg_fallback_${Math.random().toString(36).slice(2, 10)}`;

        dataStream.write(formatDataStreamPart('start_step', { messageId }));
        dataStream.write(
          formatDataStreamPart('tool_call', {
            toolCallId,
            toolName: fallback.toolName,
            args: fallback.args,
          })
        );
        dataStream.write(
          formatDataStreamPart('tool_result', {
            toolCallId,
            result: fallback.result,
          })
        );
        dataStream.write(formatDataStreamPart('text', fallback.reply));
        dataStream.write(
          formatDataStreamPart('finish_step', {
            finishReason: 'stop',
            isContinued: false,
          })
        );
        dataStream.write(
          formatDataStreamPart('finish_message', {
            finishReason: 'stop',
          })
        );
      } finally {
        options.onComplete?.();
      }
    },
    onError: () =>
      'Unable to process your request right now. Please try again.',
  });
}
