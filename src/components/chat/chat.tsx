'use client';
import { useChat } from '@ai-sdk/react';
import { AnimatePresence, motion } from 'framer-motion';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

// Component imports
import ChatBottombar from '@/components/chat/chat-bottombar';
import ChatLanding from '@/components/chat/chat-landing';
import ChatMessageContent from '@/components/chat/chat-message-content';
import { SimplifiedChatView } from '@/components/chat/simple-chat-view';
import {
  ChatBubble,
  ChatBubbleMessage,
} from '@/components/ui/chat/chat-bubble';
import WelcomeModal from '@/components/welcome-modal';
import { Clock, Info, Loader2, RotateCcw, X } from 'lucide-react';
import { GitHubStarButton } from '@/components/ui/github-star-button';
import HelperBoost from './HelperBoost';

const MAX_QUEUED_QUERIES = 3;
const QUEUE_DRAIN_DELAY_MS = 650;
const DEFAULT_COOLDOWN_SECONDS = 5;

function parseChatError(rawMessage: string): {
  message: string;
  retryAfterSeconds?: number;
  isRateLimit: boolean;
} {
  const trimmed = (rawMessage || '').trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as {
        error?: unknown;
        retryAfterSeconds?: unknown;
        code?: unknown;
      };
      const message =
        typeof parsed.error === 'string' && parsed.error.trim().length > 0
          ? parsed.error
          : 'Too many requests. Please wait a moment and try again.';
      const retryAfterSeconds =
        typeof parsed.retryAfterSeconds === 'number' &&
        Number.isFinite(parsed.retryAfterSeconds)
          ? Math.max(1, Math.ceil(parsed.retryAfterSeconds))
          : undefined;
      const isRateLimit =
        Boolean(retryAfterSeconds) ||
        parsed.code === 'CONCURRENT_REQUEST' ||
        parsed.code === 'short_burst' ||
        parsed.code === 'minute_limit' ||
        parsed.code === 'hourly_limit' ||
        /rate|wait|slow down|already in progress|too many/i.test(message);
      return { message, retryAfterSeconds, isRateLimit };
    } catch {
      // fall through to string inspection
    }
  }

  const lower = trimmed.toLowerCase();
  const isRateLimit =
    lower.includes('429') ||
    lower.includes('too many requests') ||
    lower.includes('rate-limit') ||
    lower.includes('rate limit') ||
    lower.includes('slow down') ||
    lower.includes('already in progress');

  const match = trimmed.match(/(\d+)\s*s\b/i);
  const retryAfterSeconds = match ? Number(match[1]) : undefined;

  return {
    message: trimmed || 'Unable to reach chat right now. Please try again.',
    retryAfterSeconds,
    isRateLimit,
  };
}

// ClientOnly component for client-side rendering
const ClientOnly = ({ children }: { children: React.ReactNode }) => {
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  if (!hasMounted) {
    return null;
  }

  return <>{children}</>;
};

// Define Avatar component props interface
interface AvatarProps {
  hasActiveTool: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isTalking: boolean;
}

// Dynamic import of Avatar component
const Avatar = dynamic<AvatarProps>(
  () =>
    Promise.resolve(({ hasActiveTool, videoRef, isTalking }: AvatarProps) => {
      // This function will only execute on the client
      const isIOS = () => {
        // Multiple detection methods
        const userAgent = window.navigator.userAgent;
        const platform = window.navigator.platform;
        const maxTouchPoints = window.navigator.maxTouchPoints || 0;

        const win = window as Window & { MSStream?: unknown };
        // UserAgent-based check
        const isIOSByUA =
          /iPad|iPhone|iPod/.test(userAgent) && !win.MSStream;

        // Platform-based check
        const isIOSByPlatform = /iPad|iPhone|iPod/.test(platform);

        // iPad Pro check
        const isIPadOS =
          platform === 'MacIntel' && maxTouchPoints > 1 && !win.MSStream;

        // Safari check
        const isSafari = /Safari/.test(userAgent) && !/Chrome/.test(userAgent);

        return isIOSByUA || isIOSByPlatform || isIPadOS || isSafari;
      };

      // Conditional rendering based on detection
      return (
        <div
          className={`flex items-center justify-center rounded-full transition-all duration-300 ${hasActiveTool ? 'h-20 w-20' : 'h-28 w-28'}`}
        >
          <div
            className="relative cursor-pointer"
            onClick={() => (window.location.href = '/')}
          >
            {isIOS() ? (
              <img
                src="/landing-memojis.png"
                alt="iOS avatar"
                className="h-full w-full scale-[1.8] object-contain"
              />
            ) : (
              <video
                ref={videoRef}
                className="h-full w-full scale-[1.8] object-contain"
                muted
                playsInline
                loop
              >
                <source src="/final_memojis.webm" type="video/webm" />
                <source src="/final_memojis_ios.mp4" type="video/mp4" />
              </video>
            )}
          </div>
        </div>
      );
    }),
  { ssr: false }
);

const MOTION_CONFIG = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 20 },
  transition: {
    duration: 0.3,
    ease: 'easeOut',
  },
};

const Chat = () => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('query');
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [isTalking, setIsTalking] = useState(false);
  const [queuedQueries, setQueuedQueries] = useState<string[]>([]);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [lastFailedQuery, setLastFailedQuery] = useState<string | null>(null);

  const isRequestActiveRef = useRef(false);
  const activeQueryRef = useRef<string | null>(null);
  const queueRef = useRef<string[]>([]);
  const cooldownUntilRef = useRef(0);
  const drainTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastUrlQueryRef = useRef<string | null>(null);
  const autoRetriedQueryRef = useRef<string | null>(null);
  const dispatchQueryRef = useRef<(query: string) => void>(() => {});

  const scheduleQueueDrain = (delayMs = QUEUE_DRAIN_DELAY_MS) => {
    if (drainTimerRef.current) {
      clearTimeout(drainTimerRef.current);
      drainTimerRef.current = null;
    }

    if (queueRef.current.length === 0) return;

    const cooldownRemainingMs = Math.max(0, cooldownUntilRef.current - Date.now());
    const effectiveDelay = Math.max(delayMs, cooldownRemainingMs + 150);

    drainTimerRef.current = setTimeout(() => {
      drainTimerRef.current = null;
      if (isRequestActiveRef.current) return;
      if (cooldownUntilRef.current > Date.now()) {
        scheduleQueueDrain(QUEUE_DRAIN_DELAY_MS);
        return;
      }
      const [nextQuery, ...rest] = queueRef.current;
      if (!nextQuery) return;
      queueRef.current = rest;
      setQueuedQueries(rest);
      dispatchQueryRef.current(nextQuery);
    }, effectiveDelay);
  };

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    stop,
    setMessages,
    setInput,
    reload,
    addToolResult,
    append,
  } = useChat({
    experimental_prepareRequestBody: ({ messages: chatMessages }) => ({
      messages: chatMessages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .slice(-20)
        .map((m) => {
          const partText = Array.isArray(m.parts)
            ? m.parts
                .filter(
                  (p): p is { type: 'text'; text: string } =>
                    p.type === 'text' && typeof p.text === 'string'
                )
                .map((p) => p.text)
                .join('\n')
            : '';
          const text = (m.content || partText).trim();
          return {
            role: m.role,
            content:
              text ||
              (m.role === 'assistant'
                ? 'Rendered interactive portfolio card.'
                : ''),
          };
        }),
    }),
    onResponse: (response) => {
      if (response) {
        setIsTalking(true);
        if (videoRef.current) {
          videoRef.current.play().catch((error) => {
            console.error('Failed to play video:', error);
          });
        }
      }
    },
    onFinish: (finishedMsg) => {
      const finishedQuery = activeQueryRef.current;
      isRequestActiveRef.current = false;
      activeQueryRef.current = null;
      setLoadingSubmit(false);
      setIsTalking(false);
      if (videoRef.current) {
        videoRef.current.pause();
      }
      const msgText =
        finishedMsg?.content?.trim() ||
        finishedMsg?.parts
          ?.filter((p) => p.type === 'text')
          .map((p) => ('text' in p ? p.text : ''))
          .join('')
          .trim() ||
        '';
      const msgHasTool = Boolean(
        finishedMsg?.parts?.some(
          (p) =>
            p.type === 'tool-invocation' && p.toolInvocation?.state === 'result'
        )
      );
      if (!msgText && !msgHasTool && finishedQuery) {
        if (autoRetriedQueryRef.current !== finishedQuery) {
          autoRetriedQueryRef.current = finishedQuery;
          setTimeout(() => {
            if (!isRequestActiveRef.current) {
              dispatchQueryRef.current(finishedQuery);
            }
          }, 500);
          return;
        }
        setLastFailedQuery(finishedQuery);
      } else {
        autoRetriedQueryRef.current = null;
        setLastFailedQuery(null);
      }
      scheduleQueueDrain(QUEUE_DRAIN_DELAY_MS);
    },
    onError: (error) => {
      const failedQuery = activeQueryRef.current;
      isRequestActiveRef.current = false;
      activeQueryRef.current = null;
      setLoadingSubmit(false);
      setIsTalking(false);
      if (videoRef.current) {
        videoRef.current.pause();
      }
      const parsed = parseChatError(error.message);
      console.error('Chat error:', error.message, error.cause);
      if (parsed.isRateLimit) {
        const waitSecs = Math.min(
          60,
          Math.max(2, parsed.retryAfterSeconds ?? DEFAULT_COOLDOWN_SECONDS)
        );
        cooldownUntilRef.current = Date.now() + waitSecs * 1000;
        setCooldownSeconds(waitSecs);
        if (failedQuery) {
          setLastFailedQuery(failedQuery);
          if (
            !queueRef.current.some(
              (q) => q.toLowerCase() === failedQuery.toLowerCase()
            ) &&
            queueRef.current.length < MAX_QUEUED_QUERIES
          ) {
            const nextQueue = [failedQuery, ...queueRef.current];
            queueRef.current = nextQueue;
            setQueuedQueries(nextQueue);
          }
        }
        toast.warning(parsed.message, { id: 'chat-rate-limit' });
        if (queueRef.current.length > 0) {
          scheduleQueueDrain(waitSecs * 1000 + 250);
        }
      } else if (
        failedQuery &&
        autoRetriedQueryRef.current !== failedQuery
      ) {
        autoRetriedQueryRef.current = failedQuery;
        toast.info('Retrying connection...', { id: 'chat-auto-retry' });
        setTimeout(() => {
          if (!isRequestActiveRef.current) {
            dispatchQueryRef.current(failedQuery);
          }
        }, 700);
      } else {
        if (failedQuery) setLastFailedQuery(failedQuery);
        toast.error(`Error: ${parsed.message}`);
        if (queueRef.current.length > 0) {
          scheduleQueueDrain(1_000);
        }
      }
    },
    onToolCall: (tool) => {
      const toolName = tool.toolCall.toolName;
      console.log('Tool call:', toolName);
    },
  });

  const dispatchQuery = (query: string) => {
    if (isRequestActiveRef.current) return;
    if (drainTimerRef.current) {
      clearTimeout(drainTimerRef.current);
      drainTimerRef.current = null;
    }
    setLastFailedQuery(null);
    lastUrlQueryRef.current = query;
    if (typeof window !== 'undefined') {
      const nextUrl = `/chat?query=${encodeURIComponent(query)}`;
      if (window.location.pathname + window.location.search !== nextUrl) {
        window.history.replaceState(null, '', nextUrl);
      }
    }
    isRequestActiveRef.current = true;
    activeQueryRef.current = query;
    setLoadingSubmit(true);
    append({
      role: 'user',
      content: query,
    });
  };
  dispatchQueryRef.current = dispatchQuery;

  const {
    currentAIMessage,
    latestUserMessage,
    hasActiveTool,
    hasRenderableAI,
  } = useMemo(() => {
    const latestAIMessageIndex = messages.findLastIndex(
      (m) => m.role === 'assistant'
    );
    const latestUserMessageIndex = messages.findLastIndex(
      (m) => m.role === 'user'
    );

    const result = {
      currentAIMessage:
        latestAIMessageIndex !== -1 ? messages[latestAIMessageIndex] : null,
      latestUserMessage:
        latestUserMessageIndex !== -1 ? messages[latestUserMessageIndex] : null,
      hasActiveTool: false,
      hasRenderableAI: false,
    };

    if (latestAIMessageIndex < latestUserMessageIndex) {
      result.currentAIMessage = null;
    }

    if (result.currentAIMessage) {
      result.hasActiveTool =
        result.currentAIMessage.parts?.some(
          (part) =>
            part.type === 'tool-invocation' &&
            part.toolInvocation?.state === 'result'
        ) || false;

      const hasText = Boolean(
        result.currentAIMessage.content?.trim() ||
          result.currentAIMessage.parts?.some(
            (part) => part.type === 'text' && Boolean(part.text?.trim())
          )
      );

      result.hasRenderableAI = result.hasActiveTool || hasText;
    }

    return result;
  }, [messages]);

  const isToolInProgress = messages.some(
    (m) =>
      m.role === 'assistant' &&
      m.parts?.some(
        (part) =>
          part.type === 'tool-invocation' &&
          part.toolInvocation?.state !== 'result'
      )
  );

  const submitQuery = (rawQuery: string) => {
    const query = rawQuery.trim();
    if (!query) return;

    const normalized = query.toLowerCase();
    const isBusy =
      isRequestActiveRef.current ||
      loadingSubmit ||
      isLoading ||
      isToolInProgress;
    const isCoolingDown = cooldownUntilRef.current > Date.now();

    if (isBusy || isCoolingDown) {
      const isDuplicate =
        activeQueryRef.current?.toLowerCase() === normalized ||
        queueRef.current.some((item) => item.toLowerCase() === normalized);

      if (isDuplicate) {
        toast.info('Already running or queued — please wait for this response.', {
          id: 'chat-queue-status',
        });
        return;
      }

      if (queueRef.current.length >= MAX_QUEUED_QUERIES) {
        toast.warning(
          `Please wait — max ${MAX_QUEUED_QUERIES} questions can be queued at once.`,
          { id: 'chat-queue-status' }
        );
        return;
      }

      const nextQueue = [...queueRef.current, query];
      queueRef.current = nextQueue;
      setQueuedQueries(nextQueue);

      if (isCoolingDown && !isBusy) {
        const waitSecs = Math.max(
          1,
          Math.ceil((cooldownUntilRef.current - Date.now()) / 1000)
        );
        toast.info(
          `Cooling down (${waitSecs}s) — queued and will run automatically.`,
          { id: 'chat-queue-status' }
        );
      } else {
        toast.info(
          `Queued (${nextQueue.length}/${MAX_QUEUED_QUERIES}) — running right after this reply.`,
          { id: 'chat-queue-status' }
        );
      }
      return;
    }

    dispatchQuery(query);
  };

  const clearQueue = () => {
    if (drainTimerRef.current) {
      clearTimeout(drainTimerRef.current);
      drainTimerRef.current = null;
    }
    queueRef.current = [];
    setQueuedQueries([]);
  };

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const interval = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil((cooldownUntilRef.current - Date.now()) / 1000)
      );
      setCooldownSeconds(remaining);
      if (remaining === 0) {
        clearInterval(interval);
        if (!isRequestActiveRef.current && queueRef.current.length > 0) {
          scheduleQueueDrain(150);
        }
      }
    }, 500);
    return () => clearInterval(interval);
  }, [cooldownSeconds]);

  useEffect(() => {
    return () => {
      if (drainTimerRef.current) {
        clearTimeout(drainTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.loop = true;
      videoRef.current.muted = true;
      videoRef.current.playsInline = true;
      videoRef.current.pause();
    }

    const trimmedInitial = initialQuery?.trim();
    if (trimmedInitial && lastUrlQueryRef.current !== trimmedInitial) {
      lastUrlQueryRef.current = trimmedInitial;
      setInput('');
      submitQuery(trimmedInitial);
    }
  }, [initialQuery]);

  useEffect(() => {
    if (videoRef.current) {
      if (isTalking) {
        videoRef.current.play().catch((error) => {
          console.error('Failed to play video:', error);
        });
      } else {
        videoRef.current.pause();
      }
    }
  }, [isTalking]);

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim()) return;
    submitQuery(input);
    setInput('');
  };

  const handleStop = () => {
    clearQueue();
    isRequestActiveRef.current = false;
    activeQueryRef.current = null;
    stop();
    setLoadingSubmit(false);
    setIsTalking(false);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  const isPendingResponse = loadingSubmit || isLoading || isToolInProgress;

  // Check if this is the initial empty state (no messages)
  const isEmptyState =
    !currentAIMessage && !latestUserMessage && !isPendingResponse;

  // Calculate header height based on hasActiveTool
  const headerHeight = hasActiveTool ? 100 : 180;

  const retryText =
    lastFailedQuery ||
    (typeof latestUserMessage?.content === 'string'
      ? latestUserMessage.content
      : '') ||
    '';

  return (
    <div className="relative h-screen overflow-hidden">
      <div className="absolute top-6 right-8 z-51 flex flex-col-reverse items-center justify-center gap-1 md:flex-row">
        <WelcomeModal
          trigger={
            <div className="hover:bg-accent cursor-pointer rounded-2xl px-3 py-1.5">
              <Info className="text-accent-foreground h-8" />
            </div>
          }
        />
        <div className="pt-1">
          <GitHubStarButton
            href="https://github.com/DharanesshMD/Dharanessh-AI-Portfolio"
            ariaLabel="Star Dharanessh portfolio on GitHub"
          />
        </div>
      </div>

      {/* Fixed Avatar Header with Gradient */}
      <div
        className="fixed top-0 right-0 left-0 z-50"
        style={{
          background:
            'linear-gradient(to bottom, rgba(255, 255, 255, 1) 0%, rgba(255, 255, 255, 0.95) 30%, rgba(255, 255, 255, 0.8) 50%, rgba(255, 255, 255, 0) 100%)',
        }}
      >
        <div
          className={`transition-all duration-300 ease-in-out ${hasActiveTool ? 'pt-6 pb-0' : 'py-6'}`}
        >
          <div className="flex justify-center">
            <ClientOnly>
              <Avatar
                hasActiveTool={hasActiveTool}
                videoRef={videoRef}
                isTalking={isTalking}
              />
            </ClientOnly>
          </div>

          <AnimatePresence>
            {latestUserMessage && !currentAIMessage && (
              <motion.div
                {...MOTION_CONFIG}
                className="mx-auto flex max-w-3xl px-4"
              >
                <ChatBubble variant="sent">
                  <ChatBubbleMessage>
                    <ChatMessageContent
                      message={latestUserMessage}
                      isLast={true}
                      isLoading={false}
                      reload={() => Promise.resolve(null)}
                    />
                  </ChatBubbleMessage>
                </ChatBubble>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="container mx-auto flex h-full max-w-3xl flex-col">
        {/* Scrollable Chat Content */}
        <div
          className="flex-1 overflow-y-auto px-2"
          style={{ paddingTop: `${headerHeight}px` }}
        >
          <AnimatePresence mode="wait">
            {isEmptyState ? (
              <motion.div
                key="landing"
                className="flex min-h-full items-center justify-center"
                {...MOTION_CONFIG}
              >
                <ChatLanding submitQuery={submitQuery} />
              </motion.div>
            ) : currentAIMessage && (hasRenderableAI || isPendingResponse) ? (
              <div className="pb-4">
                <SimplifiedChatView
                  message={currentAIMessage}
                  isLoading={isLoading}
                  reload={reload}
                  addToolResult={addToolResult}
                  onFollowUp={submitQuery}
                />
              </div>
            ) : isPendingResponse ? (
              <motion.div
                key="loading"
                {...MOTION_CONFIG}
                className="px-4 pt-18"
              >
                <ChatBubble variant="received">
                  <ChatBubbleMessage isLoading />
                </ChatBubble>
              </motion.div>
            ) : (
              latestUserMessage && (
                <motion.div
                  key="retry-fallback"
                  {...MOTION_CONFIG}
                  className="px-4 pt-18"
                >
                  <ChatBubble variant="received">
                    <ChatBubbleMessage>
                      <div className="flex flex-wrap items-center gap-3 text-sm">
                        <span>
                          {cooldownSeconds > 0
                            ? `Rate-limit cooldown — retrying in ${cooldownSeconds}s.`
                            : 'No response received — click Retry to ask again.'}
                        </span>
                        {retryText && cooldownSeconds === 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              autoRetriedQueryRef.current = null;
                              submitQuery(retryText);
                            }}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0171E3] px-3 py-1 text-xs font-medium text-white hover:bg-blue-600"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Retry
                          </button>
                        )}
                      </div>
                    </ChatBubbleMessage>
                  </ChatBubble>
                </motion.div>
              )
            )}
          </AnimatePresence>
        </div>

        {/* Fixed Bottom Bar */}
        <div className="sticky bottom-0 bg-white px-2 pt-3 md:px-0 md:pb-4">
          <div className="relative flex flex-col items-center gap-3">
            {(cooldownSeconds > 0 || queuedQueries.length > 0) && (
              <div
                role="status"
                aria-live="polite"
                className={`flex max-w-full items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium shadow-xs ${
                  cooldownSeconds > 0
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-blue-200 bg-blue-50 text-blue-800'
                }`}
              >
                {cooldownSeconds > 0 ? (
                  <Clock className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                )}
                <span className="truncate">
                  {cooldownSeconds > 0
                    ? `Please wait ${cooldownSeconds}s${
                        queuedQueries.length > 0
                          ? ` — "${queuedQueries[0]}" queued (${queuedQueries.length})`
                          : ''
                      }`
                    : `Queued (${queuedQueries.length}/${MAX_QUEUED_QUERIES}): "${queuedQueries[0]}"`}
                </span>
                {queuedQueries.length > 0 && (
                  <button
                    type="button"
                    onClick={clearQueue}
                    aria-label="Cancel queued questions"
                    className="ml-1 inline-flex items-center rounded-full p-0.5 hover:bg-black/10"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
            <HelperBoost submitQuery={submitQuery} setInput={setInput} />
            <ChatBottombar
              input={input}
              handleInputChange={handleInputChange}
              handleSubmit={onSubmit}
              isLoading={isLoading}
              stop={handleStop}
              isToolInProgress={isToolInProgress}
              queuedCount={queuedQueries.length}
              cooldownSeconds={cooldownSeconds}
            />
          </div>
        </div>
        {/* <a
          href="https://x.com/dharun"
          target="_blank"
          rel="noopener noreferrer"
          className="fixed right-3 bottom-0 z-10 mb-4 hidden cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm hover:underline md:block"
        >
          @dharun
        </a> */}
      </div>
    </div>
  );
};

export default Chat;
