import type { AgentToRendererMessage } from '@a2ui/web_core/v1_0';
import { z } from 'zod';

export const PORTFOLIO_CATALOG_ID =
  'https://dharanessh-ai-portfolio.vercel.app/a2ui/catalog/v1.json';

export const A2UI_PROTOCOL_VERSION = '1.0' as const;

export const ALLOWED_A2UI_COMPONENTS = new Set([
  'Column',
  'Row',
  'List',
  'Card',
  'Text',
  'Button',
  'Divider',
  'MetricCard',
  'BadgeList',
  'ProjectShowcase',
  'ProfileCard',
  'ExperienceTimeline',
  'SkillsGrid',
  'ResumeCard',
  'ContactCard',
  'CalendarScheduler',
]);

const MAX_COMPONENTS_PER_SURFACE = 48;
const MAX_FOLLOWUPS = 4;

export interface FollowUpChip {
  label: string;
  query: string;
}

export const RenderA2uiInputSchema = z.object({
  title: z
    .string()
    .min(1)
    .max(120)
    .describe('Concise heading for the dynamic UI card'),
  subtitle: z
    .string()
    .max(240)
    .optional()
    .describe('Optional one-line subtitle or summary'),
  metrics: z
    .array(
      z.object({
        label: z.string().min(1).max(60),
        value: z.string().min(1).max(60),
        detail: z.string().max(120).optional(),
      })
    )
    .max(4)
    .optional()
    .describe(
      'Optional verified stat cards ONLY when exact facts exist in portfolio data (e.g. Year, Open Source, or verified benchmarks like 872 tests on Mobile Agent / <200ms P99 on Financial RAG). NEVER invent GitHub stars, latencies, QPS, or counts; omit if none apply.'
    ),
  sections: z
    .array(
      z.object({
        heading: z.string().min(1).max(80),
        body: z.string().min(1).max(1000),
        bullets: z.array(z.string().min(1).max(240)).max(6).optional(),
      })
    )
    .min(1)
    .max(5)
    .describe('Structured cards/sections answering the user query'),
  badges: z
    .array(z.string().min(1).max(40))
    .max(12)
    .optional()
    .describe('Optional technology/skill pill badges'),
  followUps: z
    .array(
      z.object({
        label: z.string().min(1).max(48),
        query: z.string().min(1).max(160),
      })
    )
    .max(MAX_FOLLOWUPS)
    .optional()
    .describe('Optional interactive follow-up buttons'),
});

export type RenderA2uiInput = z.infer<typeof RenderA2uiInputSchema>;

export type PortfolioSectionType =
  | 'ProjectShowcase'
  | 'ProfileCard'
  | 'ExperienceTimeline'
  | 'SkillsGrid'
  | 'ResumeCard'
  | 'ContactCard'
  | 'CalendarScheduler';

export interface A2uiToolResult {
  summary: string;
  a2uiMessages: AgentToRendererMessage[];
}

function makeSurfaceId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^A-Za-z0-9_]/g, '_').replace(/^[^A-Za-z_]/, 's_');
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${cleanPrefix}_${suffix}`;
}

/**
 * Formats a concise Step-2 summary for the LLM via AI SDK's
 * experimental_toToolResultContent so the model never re-ingests raw A2UI JSON
 * or leaks surfaceIds / {{a2ui:...}} placeholders in text output.
 */
export function summarizeA2uiToolForModel(result: A2uiToolResult) {
  return [
    {
      type: 'text' as const,
      text: `A2UI interactive surface rendered cleanly (${result.summary}). Write a brief 1-2 sentence conversational follow-up for the visitor without outputting JSON, component trees, or surface placeholders.`,
    },
  ];
}

/**
 * Builds A2UI v1.0 messages wrapping one of the signature portfolio components
 * (e.g. ProjectShowcase preserving the custom thumbnail carousel) plus interactive
 * A2UI follow-up action buttons. All component IDs use UAX #31 identifiers.
 */
export function buildPortfolioSectionSurface(
  sectionComponent: PortfolioSectionType,
  followUps: FollowUpChip[],
  summary: string
): A2uiToolResult {
  const surfaceId = makeSurfaceId(sectionComponent.toLowerCase());
  const components: Array<Record<string, unknown>> = [];
  const rootChildren: string[] = ['section_main'];

  components.push({
    id: 'section_main',
    component: sectionComponent,
  });

  const safeFollowUps = followUps.slice(0, MAX_FOLLOWUPS);
  if (safeFollowUps.length > 0) {
    const rowChildren: string[] = [];
    safeFollowUps.forEach((item, idx) => {
      const btnId = `followup_btn_${idx}`;
      const labelId = `followup_lbl_${idx}`;
      rowChildren.push(btnId);
      components.push({
        id: labelId,
        component: 'Text',
        text: item.label,
        variant: 'caption',
      });
      components.push({
        id: btnId,
        component: 'Button',
        child: labelId,
        variant: 'default',
        action: {
          event: {
            name: 'ask_followup',
            context: { query: item.query },
          },
        },
      });
    });

    components.push({
      id: 'followup_divider',
      component: 'Divider',
      axis: 'horizontal',
    });
    components.push({
      id: 'followup_row',
      component: 'Row',
      children: rowChildren,
      justify: 'start',
      align: 'center',
    });

    rootChildren.push('followup_divider', 'followup_row');
  }

  components.unshift({
    id: 'root',
    component: 'Column',
    children: rootChildren,
    align: 'stretch',
  });

  const a2uiMessages = [
    {
      version: A2UI_PROTOCOL_VERSION,
      createSurface: {
        surfaceId,
        catalogId: PORTFOLIO_CATALOG_ID,
      },
    },
    {
      version: A2UI_PROTOCOL_VERSION,
      updateComponents: {
        surfaceId,
        components,
      },
    },
  ] as unknown as AgentToRendererMessage[];

  return { summary, a2uiMessages };
}

/**
 * Compiles structured LLM response sections into verified A2UI v1.0 protocol messages
 * with reactive @path data bindings and interactive follow-up buttons.
 */
export function compileDynamicA2uiSurface(
  input: RenderA2uiInput
): A2uiToolResult {
  const surfaceId = makeSurfaceId('dynamic');
  const components: Array<Record<string, unknown>> = [];
  const dataModel: Record<string, unknown> = {
    title: input.title,
    subtitle: input.subtitle ?? '',
  };
  const rootChildren: string[] = ['header_title'];

  components.push({
    id: 'header_title',
    component: 'Text',
    text: { '@path': '/title' },
    variant: 'h2',
  });

  if (input.subtitle) {
    components.push({
      id: 'header_subtitle',
      component: 'Text',
      text: { '@path': '/subtitle' },
      variant: 'caption',
    });
    rootChildren.push('header_subtitle');
  }

  const safeMetrics = (input.metrics ?? []).filter(
    (m) => !/\bstar(s)?\b/i.test(`${m.label} ${m.value} ${m.detail ?? ''}`)
  );

  if (safeMetrics.length > 0) {
    const metricIds: string[] = [];
    safeMetrics.forEach((m, idx) => {
      const id = `metric_${idx}`;
      metricIds.push(id);
      dataModel[`metric_${idx}`] = m;
      components.push({
        id,
        component: 'MetricCard',
        label: { '@path': `/metric_${idx}/label` },
        value: { '@path': `/metric_${idx}/value` },
        ...(m.detail ? { detail: { '@path': `/metric_${idx}/detail` } } : {}),
      });
    });

    components.push({
      id: 'metrics_row',
      component: 'Row',
      children: metricIds,
      justify: 'start',
      align: 'stretch',
    });
    rootChildren.push('metrics_row');
  }

  input.sections.forEach((sec, idx) => {
    const cardId = `sec_card_${idx}`;
    const colId = `sec_col_${idx}`;
    const headingId = `sec_head_${idx}`;
    const bodyId = `sec_body_${idx}`;
    const secChildren = [headingId, bodyId];

    const formattedBody =
      sec.bullets && sec.bullets.length > 0
        ? `${sec.body}\n\n${sec.bullets.map((b) => `- ${b}`).join('\n')}`
        : sec.body;

    dataModel[`section_${idx}`] = {
      heading: sec.heading,
      body: formattedBody,
    };

    components.push({
      id: headingId,
      component: 'Text',
      text: { '@path': `/section_${idx}/heading` },
      variant: 'h3',
    });
    components.push({
      id: bodyId,
      component: 'Text',
      text: { '@path': `/section_${idx}/body` },
      variant: 'body',
    });
    components.push({
      id: colId,
      component: 'Column',
      children: secChildren,
      align: 'stretch',
    });
    components.push({
      id: cardId,
      component: 'Card',
      child: colId,
    });
    rootChildren.push(cardId);
  });

  if (input.badges && input.badges.length > 0) {
    dataModel.badges = input.badges;
    components.push({
      id: 'badges_list',
      component: 'BadgeList',
      items: { '@path': '/badges' },
    });
    rootChildren.push('badges_list');
  }

  if (input.followUps && input.followUps.length > 0) {
    const rowChildren: string[] = [];
    input.followUps.slice(0, MAX_FOLLOWUPS).forEach((fu, idx) => {
      const btnId = `dyn_btn_${idx}`;
      const lblId = `dyn_lbl_${idx}`;
      rowChildren.push(btnId);
      components.push({
        id: lblId,
        component: 'Text',
        text: fu.label,
        variant: 'caption',
      });
      components.push({
        id: btnId,
        component: 'Button',
        child: lblId,
        variant: 'default',
        action: {
          event: {
            name: 'ask_followup',
            context: { query: fu.query },
          },
        },
      });
    });

    components.push({
      id: 'dyn_divider',
      component: 'Divider',
      axis: 'horizontal',
    });
    components.push({
      id: 'dyn_followups',
      component: 'Row',
      children: rowChildren,
      justify: 'start',
      align: 'center',
    });
    rootChildren.push('dyn_divider', 'dyn_followups');
  }

  components.unshift({
    id: 'root',
    component: 'Column',
    children: rootChildren,
    align: 'stretch',
  });

  const a2uiMessages = [
    {
      version: A2UI_PROTOCOL_VERSION,
      createSurface: {
        surfaceId,
        catalogId: PORTFOLIO_CATALOG_ID,
      },
    },
    {
      version: A2UI_PROTOCOL_VERSION,
      updateComponents: {
        surfaceId,
        components,
      },
    },
    {
      version: A2UI_PROTOCOL_VERSION,
      updateDataModel: {
        surfaceId,
        path: '/',
        value: dataModel,
      },
    },
  ] as unknown as AgentToRendererMessage[];

  return {
    summary: input.subtitle ? `${input.title}: ${input.subtitle}` : input.title,
    a2uiMessages,
  };
}

/**
 * Validates untrusted A2UI v1.0 message payloads against strict portfolio allowlists
 * and complexity caps before mounting into the MessageProcessor.
 */
export function validateA2uiMessages(
  messages: unknown
): AgentToRendererMessage[] | null {
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 10) {
    return null;
  }

  for (const msg of messages) {
    if (!msg || typeof msg !== 'object') return null;
    const record = msg as Record<string, unknown>;
    if (record.version !== A2UI_PROTOCOL_VERSION) return null;

    if ('createSurface' in record && record.createSurface) {
      const cs = record.createSurface as Record<string, unknown>;
      if (cs.catalogId !== PORTFOLIO_CATALOG_ID) return null;
      if (typeof cs.surfaceId !== 'string' || cs.surfaceId.length > 80) {
        return null;
      }
    }

    if ('updateComponents' in record && record.updateComponents) {
      const uc = record.updateComponents as Record<string, unknown>;
      if (
        !Array.isArray(uc.components) ||
        uc.components.length === 0 ||
        uc.components.length > MAX_COMPONENTS_PER_SURFACE
      ) {
        return null;
      }

      const seenIds = new Set<string>();
      for (const comp of uc.components) {
        if (!comp || typeof comp !== 'object') return null;
        const c = comp as Record<string, unknown>;
        if (
          typeof c.id !== 'string' ||
          !/^[A-Za-z_][A-Za-z0-9_]*$/.test(c.id) ||
          seenIds.has(c.id)
        ) {
          return null;
        }
        seenIds.add(c.id);
        if (
          typeof c.component !== 'string' ||
          !ALLOWED_A2UI_COMPONENTS.has(c.component)
        ) {
          return null;
        }
      }
    }
  }

  return messages as AgentToRendererMessage[];
}

export function isA2uiToolResult(val: unknown): val is A2uiToolResult {
  if (!val || typeof val !== 'object') return false;
  const obj = val as Record<string, unknown>;
  return Array.isArray(obj.a2uiMessages);
}
