'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { A2uiSurface, MarkdownComponentContext } from '@a2ui/react';
import { MessageProcessor, type SurfaceModel } from '@a2ui/web_core';
import type { ActionPayload } from '@a2ui/web_core/v1_0';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { portfolioCatalog } from '@/lib/a2ui/catalog';
import { validateA2uiMessages } from '@/lib/a2ui/protocol';

interface A2uiSurfaceRendererProps {
  messages: unknown;
  onFollowUp?: (query: string) => void;
}

const SafeA2uiMarkdown = ({ markdown }: { markdown: string }) => (
  <div className="prose dark:prose-invert max-w-none text-sm leading-relaxed sm:text-base">
    <Markdown
      remarkPlugins={[remarkGfm]}
      components={{
        p: ({ children }) => (
          <p className="my-1 break-words whitespace-pre-wrap">{children}</p>
        ),
        ul: ({ children }) => (
          <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>
        ),
        ol: ({ children }) => (
          <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>
        ),
        li: ({ children }) => <li>{children}</li>,
        a: ({ href, children }) => {
          const isSafeHref =
            typeof href === 'string' &&
            (/^(https?:|mailto:)/i.test(href) || href.startsWith('/'));
          if (!isSafeHref) return <span>{children}</span>;
          return (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-500 hover:underline"
            >
              {children}
            </a>
          );
        },
      }}
    >
      {markdown}
    </Markdown>
  </div>
);

export default function A2uiSurfaceRenderer({
  messages,
  onFollowUp,
}: A2uiSurfaceRendererProps) {
  const messagesKey = useMemo(() => {
    try {
      return JSON.stringify(messages ?? null);
    } catch {
      return '';
    }
  }, [messages]);

  const validatedMessages = useMemo(() => {
    if (!messagesKey) return validateA2uiMessages(messages);
    try {
      return validateA2uiMessages(JSON.parse(messagesKey));
    } catch {
      return validateA2uiMessages(messages);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messagesKey]);

  const onFollowUpRef = useRef(onFollowUp);
  onFollowUpRef.current = onFollowUp;

  const [surfaces, setSurfaces] = useState<SurfaceModel[]>([]);

  useEffect(() => {
    if (!validatedMessages) {
      setSurfaces([]);
      return;
    }

    const processor = new MessageProcessor(
      [portfolioCatalog],
      (action: ActionPayload) => {
        if (action.name === 'ask_followup') {
          const query = action.context?.query;
          if (
            typeof query === 'string' &&
            query.trim().length > 0 &&
            query.length <= 200
          ) {
            onFollowUpRef.current?.(query.trim());
          }
          return;
        }

        if (action.name === 'open_link') {
          const url = action.context?.url;
          if (
            typeof url === 'string' &&
            (/^(https?:|mailto:)/i.test(url) || url.startsWith('/'))
          ) {
            window.open(url, '_blank', 'noopener,noreferrer');
          }
        }
      },
      {
        version: 'v1.0',
        reportErrorsOnly: true,
        errorHandler: (err) => {
          console.error('[A2UI] Surface error:', JSON.stringify(err));
        },
      }
    );

    const sync = () => {
      setSurfaces(Array.from(processor.model.surfacesMap.values()));
    };
    const createdSub = processor.onSurfaceCreated(sync);
    const deletedSub = processor.onSurfaceDeleted(sync);

    processor.processMessages(validatedMessages);
    sync();

    return () => {
      createdSub.unsubscribe();
      deletedSub.unsubscribe();
      processor.dispose();
    };
  }, [validatedMessages]);

  if (!validatedMessages || surfaces.length === 0) {
    return null;
  }

  return (
    <MarkdownComponentContext.Provider value={SafeA2uiMarkdown}>
      <div className="a2ui-surface w-full space-y-4">
        {surfaces.map((surface) => (
          <A2uiSurface
            key={surface.id}
            surface={surface as SurfaceModel<never>}
          />
        ))}
      </div>
    </MarkdownComponentContext.Provider>
  );
}
