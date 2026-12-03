
import Link from "next/link";
import {
    Sparkles,
    ShieldCheck,
    WandSparkles,
    GitCompareArrows,
} from "lucide-react";

import ThemeToggle from "@/components/ui/ThemeToggle";

const benefits = [
    {
        icon: WandSparkles,
        text: "Create and optimize AI prompts",
    },
    {
        icon: GitCompareArrows,
        text: "Compare prompt quality",
    },
    {
        icon: ShieldCheck,
        text: "Keep your prompt workspace organized",
    },
];

export default function AuthLayout({ children, mode = "login" }) {


    return (
        <main className="relative flex min-h-screen overflow-hidden bg-background">
            {/* Background decoration */}
            <div className="pointer-events-none absolute -left-40 top-0 size-96 rounded-full bg-primary/10 blur-[120px]" />
            <div className="pointer-events-none absolute -bottom-40 right-0 size-96 rounded-full bg-primary/10 blur-[120px]" />

            {/* Brand panel */}
            <section className="relative hidden w-1/2 flex-col justify-between overflow-hidden border-r border-border bg-surface/60 p-12 lg:flex xl:p-16">
                <Link href="/" className="inline-flex w-fit items-center gap-3">
                    <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-white shadow-lg shadow-primary/20">
                        <Sparkles size={22} />
                    </div>

                    <span className="font-display text-xl font-bold tracking-tight">
                        Smarter<span className="text-primary">Prompt</span>
                    </span>
                </Link>

                <div className="relative z-10 max-w-lg">
                    <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
                        <Sparkles size={13} />
                        Your AI prompt workspace
                    </div>

                    <h1 className="font-display text-4xl font-bold leading-tight xl:text-5xl">
                        Turn better prompts into
                        <span className="block text-primary-soft">
                            smarter results.
                        </span>
                    </h1>

                    <p className="mt-5 max-w-md text-sm leading-7 text-secondary">
                        A focused workspace to create, optimize, compare, and
                        organize prompts for more effective AI interactions.
                    </p>

                    <div className="mt-10 space-y-5">
                        {benefits.map((benefit) => {
                            const Icon = benefit.icon;

                            return (
                                <div
                                    key={benefit.text}
                                    className="flex items-center gap-3 text-sm text-secondary"
                                >
                                    <div className="flex size-9 items-center justify-center rounded-lg border border-border bg-elevated text-primary">
                                        <Icon size={17} />
                                    </div>

                                    {benefit.text}
                                </div>
                            );
                        })}
                    </div>
                </div>

                <p className="text-xs text-muted">
                    Smarter Prompt System · Your AI Prompt Workspace
                </p>
            </section>

            {/* Form panel */}
            <section className="relative flex flex-1 flex-col">
                <div className="flex items-center justify-between p-5 sm:p-8 lg:justify-end">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 font-display text-sm font-bold lg:hidden"
                    >
                        <Sparkles size={19} className="text-primary" />
                        SmarterPrompt
                    </Link>

                    <ThemeToggle />
                </div>

                <div className="flex flex-1 items-center justify-center px-5 pb-12 sm:px-8">
                    <div className="w-full max-w-md animate-fade-in">
                        {children}
                    </div>
                </div>

                <footer className="px-5 pb-6 text-center text-xs text-muted">
                    © 2026 Smarter Prompt System. All rights reserved.
                </footer>
            </section>
        </main>
    );
}
