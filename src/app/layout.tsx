import { Analytics } from "@vercel/analytics/react"
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// Load Inter font for non-Apple devices
const inter = Inter({ 
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Dharanessh M D — AI/ML Engineer Portfolio",
  description: "Interactive AI portfolio of Dharanessh M D, AI/ML Engineer and Founding AI Engineer specializing in Multi-Agent Systems, RAG pipelines, and LLM applications",
  keywords: [
    "Dharanessh M D",
    "Dharun",
    "AI/ML Engineer",
    "Founding AI Engineer",
    "Multi-Agent Systems",
    "LangGraph",
    "RAG",
    "LLM",
    "Portfolio",
    "Next.js"
  ],
  authors: [
    {
      name: "Dharanessh M D",
      url: "https://dharanessh-ai-portfolio.vercel.app/",
    },
  ],
  creator: "Dharanessh M D",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://dharanessh-ai-portfolio.vercel.app/",
    title: "Dharanessh M D — AI/ML Engineer Portfolio",
    description: "Interactive AI portfolio showcasing multi-agent systems, RAG pipelines, and AI/ML engineering work",
    siteName: "Dharanessh AI Portfolio",
  },
  // twitter: {
  //   card: "summary_large_image",
  //   title: "Dharun Portfolio",
  //   description: "Interactive portfolio with an AI-powered Memoji that answers questions about me",
  //   creator: "@DharunesshMD",
  // },
  icons: {
    icon: [
      {
        url: "/favicon.png",
        sizes: "any",
      }
    ],
    shortcut: "/favicon.png?v=2",
    apple: "/apple-touch-icon.svg?v=2",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="icon" href="/favicon.png" sizes="any" />
      </head>
      <body
        className={cn(
          "min-h-screen bg-background font-sans antialiased",
          inter.variable,
        )}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
        >
          <main className="flex min-h-screen flex-col">
            {children}
          </main>
          <Toaster />
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}