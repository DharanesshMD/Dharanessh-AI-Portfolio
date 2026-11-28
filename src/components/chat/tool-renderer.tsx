'use client';

import { isA2uiToolResult } from '@/lib/a2ui/protocol';
import A2uiSurfaceRenderer from './a2ui-surface-renderer';
import { Contact } from '../contact';
import ExperienceCard from '../ExperienceCard';
import InternshipCard from '../InternshipCard';
import { Presentation } from '../presentation';
import AllProjects from '../projects/AllProjects';
import Resume from '../resume';
import Skills from '../skills';
import Sports from '../sport';

interface ToolInvocationItem {
  toolCallId: string;
  toolName: string;
  result?: unknown;
}

interface ToolRendererProps {
  toolInvocations: Array<ToolInvocationItem | null | undefined>;
  messageId?: string;
  onFollowUp?: (query: string) => void;
}

export default function ToolRenderer({
  toolInvocations,
  onFollowUp,
}: ToolRendererProps) {
  return (
    <div className="w-full transition-all duration-300">
      {toolInvocations.map((tool) => {
        if (!tool) return null;
        const { toolCallId, toolName, result } = tool;

        // Render A2UI v1.0 surfaces directly when provided by portfolio or generative tools
        if (isA2uiToolResult(result)) {
          return (
            <div key={toolCallId} className="w-full rounded-lg">
              <A2uiSurfaceRenderer
                messages={result.a2uiMessages}
                onFollowUp={onFollowUp}
              />
            </div>
          );
        }

        // Legacy fallback rendering by tool name
        switch (toolName) {
          case 'getProjects':
            return (
              <div
                key={toolCallId}
                className="w-full overflow-hidden rounded-lg"
              >
                <AllProjects />
              </div>
            );

          case 'getPresentation':
            return (
              <div
                key={toolCallId}
                className="w-full overflow-hidden rounded-lg"
              >
                <Presentation />
              </div>
            );

          case 'getExperience':
            return (
              <div
                key={toolCallId}
                className="w-full overflow-hidden rounded-lg"
              >
                <ExperienceCard />
              </div>
            );

          case 'getResume':
            return (
              <div key={toolCallId} className="w-full rounded-lg">
                <Resume />
              </div>
            );

          case 'getContact':
            return (
              <div key={toolCallId} className="w-full rounded-lg">
                <Contact />
              </div>
            );

          case 'getSkills':
            return (
              <div key={toolCallId} className="w-full rounded-lg">
                <Skills />
              </div>
            );

          case 'getSports':
            return (
              <div key={toolCallId} className="w-full rounded-lg">
                <Sports />
              </div>
            );

          case 'getInternship':
            return (
              <div key={toolCallId} className="w-full rounded-lg">
                <InternshipCard />
              </div>
            );

          default:
            return (
              <div
                key={toolCallId}
                className="bg-secondary/10 w-full rounded-lg p-4"
              >
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-lg font-medium">{toolName}</h3>
                  <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs text-green-800 dark:bg-green-900 dark:text-green-100">
                    Tool Result
                  </span>
                </div>
                <div className="mt-2">
                  {typeof result === 'object' ? (
                    <pre className="bg-secondary/20 overflow-x-auto rounded p-3 text-sm">
                      {JSON.stringify(result, null, 2)}
                    </pre>
                  ) : (
                    <p>{String(result)}</p>
                  )}
                </div>
              </div>
            );
        }
      })}
    </div>
  );
}
