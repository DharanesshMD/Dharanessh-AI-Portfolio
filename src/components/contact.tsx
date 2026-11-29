'use client';

import React from 'react';
import Link from 'next/link';
import { Calendar, ChevronRight } from 'lucide-react';

export function Contact() {
  const contactInfo = {
    name: 'Dharanessh M D',
    email: 'dharanessh.md@gmail.com',
    phone: '+91-9943082281',
    handle: '@DharanesshMD',
    socials: [
      {
        name: 'GitHub',
        url: 'https://github.com/DharanesshMD',
      },
      {
        name: 'LinkedIn',
        url: 'https://www.linkedin.com/in/dharanessh-md/',
      },
      {
        name: 'Discord',
        url: 'https://discordapp.com/users/549108275594002442',
      },
    ],
  };

  const openLink = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="mx-auto mt-8 w-full">
      <div className="bg-accent w-full overflow-hidden rounded-3xl px-6 py-8 font-sans sm:px-10 md:px-16 md:py-12">
        {/* Header Section */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-foreground text-3xl font-semibold md:text-4xl">
            Contacts
          </h2>
          <span className="text-muted-foreground mt-2 sm:mt-0">
            {contactInfo.handle}
          </span>
        </div>

        {/* Email & Phone Section */}
        <div className="mt-8 flex flex-col md:mt-10">
          <div
            className="group mb-3 cursor-pointer"
            onClick={() => openLink(`mailto:${contactInfo.email}`)}
          >
            <div className="flex items-center gap-1">
              <span className="text-base font-medium text-blue-500 hover:underline sm:text-lg">
                {contactInfo.email}
              </span>
              <ChevronRight className="h-5 w-5 text-blue-500 transition-transform duration-300 group-hover:translate-x-1" />
            </div>
          </div>

          <div
            className="group mb-5 cursor-pointer"
            onClick={() => openLink(`tel:${contactInfo.phone}`)}
          >
            <span className="text-muted-foreground hover:text-foreground text-sm transition-colors">
              {contactInfo.phone} · Bangalore, India
            </span>
          </div>

          {/* Social Links & Calendar CTA */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-x-6 gap-y-5 sm:gap-x-8">
              {contactInfo.socials.map((social) => (
                <button
                  key={social.name}
                  className="text-muted-foreground hover:text-foreground cursor-pointer text-sm transition-colors"
                  onClick={() => openLink(social.url)}
                  title={social.name}
                >
                  {social.name}
                </button>
              ))}
            </div>

            <Link
              href="/chat?query=I%20want%20to%20book%20a%2030-minute%20call%20on%20Google%20Calendar"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0171E3] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-600 sm:text-sm"
            >
              <Calendar className="h-3.5 w-3.5" />
              <span>Book a 30-min Call</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Contact;
