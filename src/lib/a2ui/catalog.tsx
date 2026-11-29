'use client';

import React from 'react';
import {
  createComponentImplementation,
  MarkdownComponentContext,
} from '@a2ui/react';
import { Catalog, type FunctionImplementation } from '@a2ui/web_core';
import { basicCatalog } from '@a2ui/web_core/catalogs/basic/v1';
import { CommonSchemas } from '@a2ui/web_core/v1_0';
import { ArrowUpRight } from 'lucide-react';
import { z } from 'zod';
import { Contact } from '@/components/contact';
import CalendarBookingCard from '@/components/calendar/calendar-booking-card';
import ExperienceCard from '@/components/ExperienceCard';
import { Presentation } from '@/components/presentation';
import AllProjects from '@/components/projects/AllProjects';
import Resume from '@/components/resume';
import Skills from '@/components/skills';
import { PORTFOLIO_CATALOG_ID } from './protocol';

/* -------------------------------------------------------------------------- */
/*  Layout & Content Primitives (Shadcn/Tailwind styled for A2UI v1.0)        */
/* -------------------------------------------------------------------------- */

const ColumnApi = {
  name: 'Column',
  schema: z.object({
    children: CommonSchemas.ChildList,
    justify: z
      .enum([
        'start',
        'center',
        'end',
        'spaceBetween',
        'spaceAround',
        'spaceEvenly',
        'stretch',
      ])
      .optional(),
    align: z.enum(['start', 'center', 'end', 'stretch']).optional(),
  }),
};

const PortfolioColumn = createComponentImplementation(
  ColumnApi,
  ({ props, buildChild }) => {
    const childIds = Array.isArray(props.children) ? props.children : [];
    const alignClass =
      props.align === 'center'
        ? 'items-center'
        : props.align === 'end'
          ? 'items-end'
          : props.align === 'start'
            ? 'items-start'
            : 'items-stretch';

    return (
      <div className={`flex w-full flex-col gap-3 ${alignClass}`}>
        {childIds.map((id) => (
          <React.Fragment key={String(id)}>{buildChild(String(id))}</React.Fragment>
        ))}
      </div>
    );
  }
);

const RowApi = {
  name: 'Row',
  schema: z.object({
    children: CommonSchemas.ChildList,
    justify: z
      .enum([
        'start',
        'center',
        'end',
        'spaceBetween',
        'spaceAround',
        'spaceEvenly',
        'stretch',
      ])
      .optional(),
    align: z.enum(['start', 'center', 'end', 'stretch']).optional(),
  }),
};

const PortfolioRow = createComponentImplementation(
  RowApi,
  ({ props, buildChild }) => {
    const childIds = Array.isArray(props.children) ? props.children : [];
    const justifyClass =
      props.justify === 'spaceBetween'
        ? 'justify-between'
        : props.justify === 'center'
          ? 'justify-center'
          : props.justify === 'end'
            ? 'justify-end'
            : 'justify-start';
    const alignClass =
      props.align === 'center'
        ? 'items-center'
        : props.align === 'stretch'
          ? 'items-stretch'
          : 'items-start';

    return (
      <div
        className={`flex w-full flex-wrap gap-2.5 ${justifyClass} ${alignClass}`}
      >
        {childIds.map((id) => (
          <React.Fragment key={String(id)}>{buildChild(String(id))}</React.Fragment>
        ))}
      </div>
    );
  }
);

const ListApi = {
  name: 'List',
  schema: z.object({
    children: CommonSchemas.ChildList,
    direction: z.enum(['vertical', 'horizontal']).optional(),
    align: z.enum(['start', 'center', 'end', 'stretch']).optional(),
  }),
};

const PortfolioList = createComponentImplementation(
  ListApi,
  ({ props, buildChild }) => {
    const childIds = Array.isArray(props.children) ? props.children : [];
    const isHorizontal = props.direction === 'horizontal';
    return (
      <div
        className={
          isHorizontal
            ? 'flex w-full flex-wrap gap-3'
            : 'flex w-full flex-col gap-2.5'
        }
      >
        {childIds.map((id) => (
          <React.Fragment key={String(id)}>{buildChild(String(id))}</React.Fragment>
        ))}
      </div>
    );
  }
);

const CardApi = {
  name: 'Card',
  schema: z.object({
    child: CommonSchemas.ComponentId,
  }),
};

const PortfolioCard = createComponentImplementation(
  CardApi,
  ({ props, buildChild }) => (
    <div className="bg-accent/70 w-full rounded-2xl border border-neutral-200/70 p-4 sm:p-5 dark:border-neutral-800">
      {buildChild(props.child)}
    </div>
  )
);

const TextApi = {
  name: 'Text',
  schema: z.object({
    text: CommonSchemas.DynamicString,
    variant: z.enum(['h1', 'h2', 'h3', 'body', 'caption']).optional(),
  }),
};

const PortfolioText = createComponentImplementation(TextApi, ({ props }) => {
  const MarkdownRenderer = React.useContext(MarkdownComponentContext);
  const text = props.text ?? '';

  if (props.variant === 'h1') {
    return (
      <h2 className="text-foreground text-xl font-bold tracking-tight sm:text-2xl">
        {text}
      </h2>
    );
  }
  if (props.variant === 'h2') {
    return (
      <h3 className="text-foreground text-lg font-semibold tracking-tight sm:text-xl">
        {text}
      </h3>
    );
  }
  if (props.variant === 'h3') {
    return (
      <h4 className="text-foreground text-base font-semibold">{text}</h4>
    );
  }
  if (props.variant === 'caption') {
    return <span className="text-muted-foreground text-xs sm:text-sm">{text}</span>;
  }

  if (MarkdownRenderer) {
    return (
      <div className="text-foreground text-sm leading-relaxed sm:text-base">
        <MarkdownRenderer markdown={text} />
      </div>
    );
  }

  return (
    <p className="text-foreground text-sm leading-relaxed whitespace-pre-wrap sm:text-base">
      {text}
    </p>
  );
});

const ButtonApi = {
  name: 'Button',
  schema: z.object({
    child: CommonSchemas.ComponentId,
    variant: z.enum(['default', 'primary', 'borderless']).optional(),
    action: CommonSchemas.Action,
  }),
};

const PortfolioButton = createComponentImplementation(
  ButtonApi,
  ({ props, buildChild }) => {
    const isPrimary = props.variant === 'primary';
    const isBorderless = props.variant === 'borderless';

    return (
      <button
        type="button"
        onClick={() => props.action?.()}
        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
          isPrimary
            ? 'bg-[#0171E3] text-white hover:bg-blue-600'
            : isBorderless
              ? 'text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-neutral-800'
              : 'border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800'
        }`}
      >
        {buildChild(props.child)}
        <ArrowUpRight className="h-3.5 w-3.5 opacity-60" />
      </button>
    );
  }
);

const DividerApi = {
  name: 'Divider',
  schema: z.object({
    axis: z.enum(['horizontal', 'vertical']).optional(),
  }),
};

const PortfolioDivider = createComponentImplementation(
  DividerApi,
  ({ props }) =>
    props.axis === 'vertical' ? (
      <div className="bg-border mx-1 h-5 w-px" />
    ) : (
      <hr className="border-border/70 my-1 w-full" />
    )
);

/* -------------------------------------------------------------------------- */
/*  Bespoke Generative Data Cards                                             */
/* -------------------------------------------------------------------------- */

const MetricCardApi = {
  name: 'MetricCard',
  schema: z.object({
    label: CommonSchemas.DynamicString,
    value: CommonSchemas.DynamicString,
    detail: CommonSchemas.DynamicString.optional(),
  }),
};

const PortfolioMetricCard = createComponentImplementation(
  MetricCardApi,
  ({ props }) => (
    <div className="bg-background/90 min-w-[140px] flex-1 rounded-2xl border border-neutral-200/80 p-3.5 dark:border-neutral-800">
      <p className="text-muted-foreground text-xs font-medium">{props.label}</p>
      <p className="text-foreground mt-1 text-lg font-bold tracking-tight">
        {props.value}
      </p>
      {props.detail ? (
        <p className="text-muted-foreground mt-0.5 text-xs">{props.detail}</p>
      ) : null}
    </div>
  )
);

const BadgeListApi = {
  name: 'BadgeList',
  schema: z.object({
    items: CommonSchemas.DynamicStringList,
  }),
};

const PortfolioBadgeList = createComponentImplementation(
  BadgeListApi,
  ({ props }) => {
    const items = Array.isArray(props.items) ? props.items : [];
    return (
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <span
            key={item}
            className="bg-secondary text-secondary-foreground rounded-full px-3 py-1 text-xs font-medium"
          >
            {item}
          </span>
        ))}
      </div>
    );
  }
);

/* -------------------------------------------------------------------------- */
/*  Signature Portfolio Section Components (Preserved inside A2UI surfaces)   */
/* -------------------------------------------------------------------------- */

const ProjectShowcaseApi = {
  name: 'ProjectShowcase',
  schema: z.object({}),
};

const PortfolioProjectShowcase = createComponentImplementation(
  ProjectShowcaseApi,
  () => (
    <div className="w-full overflow-hidden rounded-lg">
      <AllProjects />
    </div>
  )
);

const ProfileCardApi = {
  name: 'ProfileCard',
  schema: z.object({}),
};

const PortfolioProfileCard = createComponentImplementation(
  ProfileCardApi,
  () => (
    <div className="w-full overflow-hidden rounded-lg">
      <Presentation />
    </div>
  )
);

const ExperienceTimelineApi = {
  name: 'ExperienceTimeline',
  schema: z.object({}),
};

const PortfolioExperienceTimeline = createComponentImplementation(
  ExperienceTimelineApi,
  () => (
    <div className="w-full overflow-hidden rounded-lg">
      <ExperienceCard />
    </div>
  )
);

const SkillsGridApi = {
  name: 'SkillsGrid',
  schema: z.object({}),
};

const PortfolioSkillsGrid = createComponentImplementation(SkillsGridApi, () => (
  <div className="w-full rounded-lg">
    <Skills />
  </div>
));

const ResumeCardApi = {
  name: 'ResumeCard',
  schema: z.object({}),
};

const PortfolioResumeCard = createComponentImplementation(ResumeCardApi, () => (
  <div className="w-full rounded-lg">
    <Resume />
  </div>
));

const ContactCardApi = {
  name: 'ContactCard',
  schema: z.object({}),
};

const PortfolioContactCard = createComponentImplementation(ContactCardApi, () => (
  <div className="w-full rounded-lg">
    <Contact />
  </div>
));

const CalendarSchedulerApi = {
  name: 'CalendarScheduler',
  schema: z.object({}),
};

const PortfolioCalendarScheduler = createComponentImplementation(
  CalendarSchedulerApi,
  () => (
    <div className="w-full rounded-lg">
      <CalendarBookingCard />
    </div>
  )
);

const basicFunctions: FunctionImplementation[] = Array.from(
  basicCatalog.functions.values()
);

/**
 * Custom A2UI v1.0 catalog restricted to verified, portfolio-safe React components.
 */
export const portfolioCatalog = new Catalog(
  PORTFOLIO_CATALOG_ID,
  '1.0',
  [
    PortfolioColumn,
    PortfolioRow,
    PortfolioList,
    PortfolioCard,
    PortfolioText,
    PortfolioButton,
    PortfolioDivider,
    PortfolioMetricCard,
    PortfolioBadgeList,
    PortfolioProjectShowcase,
    PortfolioProfileCard,
    PortfolioExperienceTimeline,
    PortfolioSkillsGrid,
    PortfolioResumeCard,
    PortfolioContactCard,
    PortfolioCalendarScheduler,
  ],
  basicFunctions
);
