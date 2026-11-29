'use client';

import { motion } from 'framer-motion';
import { Award, Briefcase, Code2, GraduationCap, Sparkles } from 'lucide-react';

interface ExperienceItem {
  role: string;
  company: string;
  period: string;
  location: string;
  highlights: string[];
  accent: string;
}

const EXPERIENCES: ExperienceItem[] = [
  {
    role: 'Founding AI Engineer',
    company: 'KronosX AI Labs',
    period: 'Sep 2025 – Present',
    location: 'Remote (US-based company) · Bangalore, India',
    highlights: [
      'Built a text-to-SQL workflow connecting schema retrieval and LangGraph agents to a Go API and Next.js workbook that turns enterprise data questions into SQL and charts',
      'Enabled source table selection, SQL inspection, and rerunning edited queries while replacing full job-history scans with indexed DynamoDB lookups',
      'Added runtime and dataset size to synthetic-data reports with structural checks and statistical similarity scores, and linked bug reports to original chat, SQL, and service logs',
    ],
    accent: 'text-purple-500',
  },
  {
    role: 'AI Researcher',
    company: 'Self-Employed',
    period: 'Oct 2024 – Sep 2025',
    location: 'Remote',
    highlights: [
      'Compared logistic regression, random forest, and gradient boosting on synthetic anemia data using three-fold cross-validation to tune each model',
      'Published the training code, open-source agentic AI systems, and prediction application on GitHub',
    ],
    accent: 'text-emerald-500',
  },
  {
    role: 'AI/ML Engineer',
    company: 'Fidelity Investments (Contract)',
    period: 'Oct 2023 – Oct 2024',
    location: 'Bangalore, India',
    highlights: [
      'Deployed machine learning models for financial services applications and tuned model inference and backend services to reduce response times',
      'Used Snowflake and SQL to manage financial data for modeling teams building and deploying models',
    ],
    accent: 'text-blue-500',
  },
  {
    role: 'Conversational AI Interface Engineer',
    company: '21K School',
    period: 'Jun 2022 – Mar 2023',
    location: 'Bangalore, India',
    highlights: [
      'Built responsive chatbot and voice interfaces for an online school',
      'Revised conversation flows using feedback from learners',
    ],
    accent: 'text-amber-500',
  },
];

const CERTIFICATIONS = [
  'Generative AI with Large Language Models, Coursera',
  'Python for Machine Learning & Data Science, Udemy',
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

      <div className="space-y-5">
        {EXPERIENCES.map((exp) => (
          <div
            key={`${exp.company}-${exp.role}`}
            className="bg-background/70 rounded-2xl p-5"
          >
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {exp.company === 'KronosX AI Labs' ? (
                  <Sparkles className={`h-4 w-4 ${exp.accent}`} />
                ) : (
                  <Code2 className={`h-4 w-4 ${exp.accent}`} />
                )}
                <h3 className="text-foreground text-lg font-semibold">
                  {exp.role}
                </h3>
              </div>
              <span className="text-muted-foreground text-xs font-medium sm:text-sm">
                {exp.period}
              </span>
            </div>
            <p className="text-muted-foreground mb-3 text-sm font-medium">
              {exp.company} · {exp.location}
            </p>
            <ul className="text-muted-foreground list-disc space-y-1.5 pl-5 text-sm">
              {exp.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Education & Certifications */}
      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="bg-background/70 rounded-2xl p-5">
          <div className="mb-2 flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-blue-500" />
            <h3 className="text-foreground text-base font-semibold">
              Education
            </h3>
          </div>
          <p className="text-foreground text-sm font-medium">
            B.E. in Computer Science and Engineering
          </p>
          <p className="text-muted-foreground text-xs">
            Anna University · 2018 – 2022 · Tamil Nadu, India
          </p>
        </div>

        <div className="bg-background/70 rounded-2xl p-5">
          <div className="mb-2 flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-500" />
            <h3 className="text-foreground text-base font-semibold">
              Certifications
            </h3>
          </div>
          <ul className="text-muted-foreground list-disc space-y-1 pl-4 text-xs">
            {CERTIFICATIONS.map((cert) => (
              <li key={cert}>{cert}</li>
            ))}
          </ul>
        </div>
      </div>
    </motion.div>
  );
}
