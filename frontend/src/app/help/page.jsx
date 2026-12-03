
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  WandSparkles,
  GitCompareArrows,
  LayoutTemplate,
  Library,
  FolderOpen,
  MessageCircleQuestion,
  Lightbulb,
  ArrowRight,
  ChevronDown,
  BookOpen,
  Sparkles,
  Mail,
  MessageCircle,
  Globe,
  Copy,
  Check,
} from "lucide-react";

import AppShell from "@/components/layout/AppShell";
import RouteGuard from "@/components/auth/RouteGuard";

const quickStartItems = [
  {
    title: "Prompt Builder",
    description:
      "Create structured AI prompts by defining your task, context, requirements, and desired output.",
    icon: WandSparkles,
    href: "/builder",
    label: "Build a prompt",
  },
  {
    title: "Prompt Optimizer",
    description:
      "Improve existing prompts with clearer instructions and better structure using AI.",
    icon: Sparkles,
    href: "/optimizer",
    label: "Optimize a prompt",
  },
  {
    title: "Prompt Comparison",
    description:
      "Compare two prompts and review their quality scores, strengths, and weaknesses.",
    icon: GitCompareArrows,
    href: "/comparison",
    label: "Compare prompts",
  },
  {
    title: "Prompt Templates",
    description:
      "Explore reusable templates and customize them for your own tasks.",
    icon: LayoutTemplate,
    href: "/templates",
    label: "Explore templates",
  },
  {
    title: "Prompt Library",
    description:
      "Save and manage your generated or optimized prompts in one place.",
    icon: Library,
    href: "/library",
    label: "Open library",
  },
  {
    title: "Collections",
    description:
      "Organize saved prompts into collections for easier access and management.",
    icon: FolderOpen,
    href: "/collections",
    label: "Manage collections",
  },
];

const faqs = [
  {
    question: "What is Smarter Prompt System?",
    answer:
      "Smarter Prompt System is an AI-powered workspace that helps you create, optimize, compare, save, and organize prompts for better AI interactions.",
  },
  {
    question: "How do I create a prompt?",
    answer:
      "Open Prompt Builder, describe your task, provide the relevant context and requirements, and generate a structured prompt.",
  },
  {
    question: "How can I improve an existing prompt?",
    answer:
      "Open Prompt Optimizer, enter your existing prompt, select your optimization goal, and let the AI improve its clarity and structure.",
  },
  {
    question: "What does Prompt Comparison do?",
    answer:
      "It evaluates two prompts using criteria such as relevance, clarity, completeness, structure, and accuracy, then provides scores and a recommendation.",
  },
  {
    question: "Can I save prompts for later?",
    answer:
      "Yes. Use the Prompt Library to save and manage prompts. You can also organize them into Collections.",
  },
  {
    question: "How do I use prompt templates?",
    answer:
      "Open Prompt Templates, select a template, provide values for its variables, and use the generated prompt for your task.",
  },
  {
    question: "What should I do if something is not working?",
    answer:
      "Try refreshing the page and checking your internet connection. If the issue continues, contact your project administrator with a description of the problem.",
  },
];

const contactItems = [
  {
    title: "WhatsApp",
    value: "+92 334 8269520",
    description: "Start a direct WhatsApp conversation.",
    icon: MessageCircle,
    href: "https://wa.me/923348269520",
    action: "Message on WhatsApp",
    external: true,
  },
  {
    title: "LinkedIn",
    value: "Connect professionally",
    description: "Visit the administrator's LinkedIn profile.",
    icon: Globe,
    href: "https://www.linkedin.com/in/alisherdev",
    action: "View LinkedIn",
    external: true,
  },
  {
    title: "Portfolio",
    value: "Ali Sher — Developer",
    description: "Explore the administrator's work and projects.",
    icon: Globe,
    href: "https://ali-sher-portfolio-dev.vercel.app/",
    action: "Visit portfolio",
    external: true,
  },
];

function HelpContent() {
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText("alisher4u23@gmail.com");
      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error("Failed to copy email:", error);
    }
  };

  return (
    <div className="space-y-7">
      {/* Welcome Section */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-primary/10 blur-3xl" />

        <div className="relative max-w-2xl">
          <div className="mb-4 flex size-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
            <MessageCircleQuestion size={24} />
          </div>

          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Help Center
          </p>

          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            How can we help you?
          </h2>

          <p className="mt-3 max-w-xl text-sm leading-7 text-secondary">
            Learn how to use Smarter Prompt System, explore its features, and
            find answers to common questions.
          </p>
        </div>
      </section>

      {/* Quick Start */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Quick Start Guide
          </h2>
          <p className="mt-1 text-sm text-muted">
            Explore the main features of your workspace.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {quickStartItems.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.title}
                href={item.href}
                className="group rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-primary/40 hover:bg-hover"
              >
                <div className="flex items-start justify-between">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon size={19} />
                  </div>

                  <ArrowRight
                    size={16}
                    className="text-muted transition-colors group-hover:text-primary"
                  />
                </div>

                <h3 className="mt-4 text-sm font-semibold text-foreground">
                  {item.title}
                </h3>

                <p className="mt-2 min-h-12 text-xs leading-6 text-secondary">
                  {item.description}
                </p>

                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  {item.label}
                  <ArrowRight size={13} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Getting Started */}
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Lightbulb size={19} />
          </div>

          <div>
            <h2 className="text-base font-semibold text-foreground">
              Getting Started
            </h2>
            <p className="text-xs text-muted">
              A simple workflow for better prompts.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          {[
            {
              number: "01",
              title: "Create",
              description:
                "Build a prompt or start with a ready-made template.",
            },
            {
              number: "02",
              title: "Improve",
              description:
                "Optimize your prompt and compare different versions.",
            },
            {
              number: "03",
              title: "Organize",
              description:
                "Save useful prompts and organize them into collections.",
            },
          ].map((step) => (
            <div key={step.number} className="flex gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-xs font-bold text-primary">
                {step.number}
              </span>

              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="mt-1 text-xs leading-6 text-secondary">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Frequently Asked Questions
          </h2>
          <p className="mt-1 text-sm text-muted">
            Find answers to common questions about the platform.
          </p>
        </div>

        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
          {faqs.map((faq, index) => (
            <details key={index} className="group p-4 sm:p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-foreground">
                <span className="flex items-center gap-3">
                  <BookOpen size={16} className="shrink-0 text-primary" />
                  {faq.question}
                </span>

                <ChevronDown
                  size={17}
                  className="shrink-0 text-muted transition-transform group-open:rotate-180"
                />
              </summary>

              <p className="mt-3 pl-7 text-xs leading-7 text-secondary">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* Contact Administrator */}
      <section className="space-y-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <MessageCircle size={19} />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-foreground">
                Contact Administrator
              </h2>
              <p className="text-sm text-muted">
                We're here to help you.
              </p>
            </div>
          </div>

          <p className="mt-3 text-sm leading-7 text-secondary">
            Have a question, found an issue, or want to share feedback?
            Contact the Smarter Prompt System administrator using any of
            the options below.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {/* Email Copy Card */}
          <div className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Mail size={19} />
              </div>
            </div>

            <h3 className="mt-4 text-sm font-semibold text-foreground">
              Email
            </h3>

            <p className="mt-1 break-all text-sm font-medium text-foreground">
              alisher4u23@gmail.com
            </p>

            <p className="mt-2 min-h-10 text-xs leading-6 text-secondary">
              Copy this email address to contact the administrator.
            </p>

            <button
              type="button"
              onClick={copyEmail}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary transition-colors hover:text-primary-hover"
            >
              {copied ? (
                <>
                  <Check size={14} />
                  Copied!
                </>
              ) : (
                <>
                  <Copy size={14} />
                  Copy Email
                </>
              )}
            </button>
          </div>

          {/* Other Contact Cards */}
          {contactItems.map((contact) => {
            const Icon = contact.icon;

            return (
              <a
                key={contact.title}
                href={contact.href}
                target={contact.external ? "_blank" : undefined}
                rel={contact.external ? "noopener noreferrer" : undefined}
                className="group rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-primary/40 hover:bg-hover"
              >
                <div className="flex items-center justify-between">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon size={19} />
                  </div>

                  <ArrowRight
                    size={16}
                    className="text-muted transition-colors group-hover:text-primary"
                  />
                </div>

                <h3 className="mt-4 text-sm font-semibold text-foreground">
                  {contact.title}
                </h3>

                <p className="mt-1 break-words text-sm font-medium text-foreground">
                  {contact.value}
                </p>

                <p className="mt-2 min-h-10 text-xs leading-6 text-secondary">
                  {contact.description}
                </p>

                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  {contact.action}
                  <ArrowRight size={13} />
                </span>
              </a>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <p className="text-xs text-muted">
          Need more help? Contact your project administrator.
        </p>

        <Link
          href="/"
          className="text-xs font-medium text-primary transition-colors hover:text-primary-hover"
        >
          Back to Dashboard
        </Link>
      </footer>
    </div>
  );
}

export default function HelpPage() {
  return (
    <RouteGuard allowedRoles={["user"]}>
      <AppShell>
        <HelpContent />
      </AppShell>
    </RouteGuard>
  );
}
