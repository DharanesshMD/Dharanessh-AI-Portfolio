'use client';

import { Card, Carousel } from '@/components/projects/apple-cards-carousel';
import { data } from '@/components/projects/Data';
import { ArrowUpRight, Github } from 'lucide-react';

export default function AllProjects() {
  const cards = data.map((card, index) => (
    <Card key={card.src} card={card} index={index} layout={false} />
  ));

  return (
    <div className="h-full w-full pt-8">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <h2 className="font-sans text-xl font-bold text-neutral-800 md:text-3xl dark:text-neutral-200">
          My Projects
        </h2>
        <a
          href="https://github.com/DharanesshMD?tab=repositories"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-1.5 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          <Github className="h-4 w-4" />
          <span>github.com/DharanesshMD</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-neutral-500" />
        </a>
      </div>
      <Carousel items={cards} />
    </div>
  );
}
