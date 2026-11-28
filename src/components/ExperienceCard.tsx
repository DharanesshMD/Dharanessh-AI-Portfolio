'use client';

import { motion } from 'framer-motion';
import { Briefcase, Code2, Sparkles } from 'lucide-react';

interface ExperienceItem {
  role: string;
  company: string;
  highlights: string[];
  accent: string;
}

const EXPERIENCES: ExperienceItem[] = [
  {
    role: 'Independent Full-Stack & AI Builder',
    company: 'Self-Employed',
    highlights: [
      'Built SaaS and AI tools from scratch using Next.js, TypeScript, Python, and FastAPI',
      'Integrated multi-provider LLM routing, voice/vision streaming, and agent workflows',
      'Actively shipping open-source AI engineering projects on GitHub',
    ],
    accent: 'text-purple-500',
  },
  {
    role: 'Software Engineer Apprentice',
    company: 'Fidelity Investments',
    highlights: [
      'Built secure microservices and REST APIs with Java and Spring Boot',
      'Optimized Snowflake queries (35% faster data retrieval)',
      'Improved UI speed by 40% using Angular and RxJS with shift-left testing',
    ],
    accent: 'text-blue-500',
  },
  {
    role: 'UX / Graphic Designer',
    company: '21K School',
    highlights: [
      'Designed modular, reusable UI systems in Figma and ReactJS',
      'Built responsive, accessible layouts with HTML5 and CSS3',
      'Improved UI performance by 35% through streamlined design workflows',
    ],
    accent: 'text-emerald-500',
  },
];

export default function ExperienceCard() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="bg-accent mx-auto mt-4 w-full max-w-4xl rounded-3xl px-6 py-8 font-sans sm:px-10"
    >
      <div className="mb-6 flex items-center gap-3">
        <Briefcase className="text-primary h-6 w-6" />
        <h2 className="text-foreground text-2xl font-semibold md:text-3xl">
          Experience
        </h2>
      </div>

      <div className="space-y-6">
        {EXPERIENCES.map((exp) => (
          <div
            key={`${exp.company}-${exp.role}`}
            className="bg-background/70 rounded-2xl p-5"
          >
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {exp.company === 'Self-Employed' ? (
                  <Sparkles className={`h-4 w-4 ${exp.accent}`} />
                ) : (
                  <Code2 className={`h-4 w-4 ${exp.accent}`} />
                )}
                <h3 className="text-foreground text-lg font-semibold">
                  {exp.role}
                </h3>
              </div>
              <span className="text-muted-foreground text-sm font-medium">
                {exp.company}
              </span>
            </div>
            <ul className="text-muted-foreground list-disc space-y-1.5 pl-5 text-sm">
              {exp.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
