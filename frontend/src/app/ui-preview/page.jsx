
"use client";

import { toast } from "sonner";
import { Sparkles, Zap, ShieldCheck, Copy } from "lucide-react";

import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Input from "@/components/ui/Input";
import Spinner from "@/components/ui/Spinner";
import Skeleton from "@/components/ui/Skeleton";
import ThemeToggle from "@/components/ui/ThemeToggle";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/Card";

export default function UIPreviewPage() {
  return (
    <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:px-8">
      <div className="mx-auto max-w-6xl space-y-10">

        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Sparkles size={23} />
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold">
                SPS UI Preview
              </h1>
              <p className="text-sm text-muted">
                Design system component showcase
              </p>
            </div>
          </div>

          <ThemeToggle />
        </header>

        {/* Buttons */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold">
            Buttons
          </h2>

          <Card>
            <CardContent className="flex flex-wrap items-center gap-3 pt-5">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Destructive</Button>
              <Button loading>Loading</Button>
              <Button size="sm">Small</Button>
              <Button size="lg">Large</Button>
              <Button disabled>Disabled</Button>
            </CardContent>
          </Card>
        </section>

        {/* Cards */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold">
            Cards
          </h2>

          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <div className="mb-2 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Sparkles size={20} />
                </div>
                <CardTitle>Prompt Generation</CardTitle>
                <CardDescription>
                  Generate structured prompts from simple ideas.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-secondary">
                  Turn your ideas into effective AI instructions.
                </p>
              </CardContent>
              <CardFooter>
                <Badge variant="primary">AI Feature</Badge>
                <span className="text-xs text-muted">Available</span>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <div className="mb-2 flex size-10 items-center justify-center rounded-xl bg-success/10 text-success">
                  <ShieldCheck size={20} />
                </div>
                <CardTitle>Prompt Library</CardTitle>
                <CardDescription>
                  Organize and manage your saved prompts.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-secondary">
                  Keep useful prompts accessible in one place.
                </p>
              </CardContent>
              <CardFooter>
                <Badge variant="success">Organized</Badge>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <div className="mb-2 flex size-10 items-center justify-center rounded-xl bg-warning/10 text-warning">
                  <Zap size={20} />
                </div>
                <CardTitle>Prompt Optimizer</CardTitle>
                <CardDescription>
                  Improve clarity and structure of prompts.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-secondary">
                  Improve your instructions with AI assistance.
                </p>
              </CardContent>
              <CardFooter>
                <Badge variant="warning">Optimization</Badge>
              </CardFooter>
            </Card>
          </div>
        </section>

        {/* Inputs */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold">
            Form Inputs
          </h2>

          <Card>
            <CardContent className="grid gap-5 pt-5 md:grid-cols-2">
              <Input
                id="prompt-title"
                label="Prompt title"
                placeholder="e.g. React component generator"
                hint="Give your prompt a descriptive title."
              />

              <Input
                id="prompt-category"
                label="Category"
                placeholder="Development"
              />

              <Input
                id="prompt-email"
                label="Email address"
                type="email"
                placeholder="you@example.com"
              />

              <Input
                id="prompt-error"
                label="Validation example"
                placeholder="Enter a value"
                error="This field is required."
              />
            </CardContent>
          </Card>
        </section>

        {/* Badges */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold">
            Status Badges
          </h2>

          <Card>
            <CardContent className="flex flex-wrap gap-3 pt-5">
              <Badge>Default</Badge>
              <Badge variant="primary">Primary</Badge>
              <Badge variant="success">Success</Badge>
              <Badge variant="error">Error</Badge>
              <Badge variant="warning">Warning</Badge>
              <Badge variant="info">Information</Badge>
            </CardContent>
          </Card>
        </section>

        {/* Loading states */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold">
            Loading States
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Spinner</CardTitle>
                <CardDescription>
                  Used for short loading operations.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex items-center gap-5">
                <Spinner size={18} />
                <Spinner size={24} />
                <Spinner size={32} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Skeleton</CardTitle>
                <CardDescription>
                  Used while content is loading.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-1/2" />
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Notifications */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold">
            Notifications
          </h2>

          <Card>
            <CardContent className="flex flex-wrap gap-3 pt-5">
              <Button
                onClick={() =>
                  toast.success("Prompt saved successfully!")
                }
              >
                Success Toast
              </Button>

              <Button
                variant="destructive"
                onClick={() =>
                  toast.error("Something went wrong.")
                }
              >
                Error Toast
              </Button>

              <Button
                variant="secondary"
                onClick={() =>
                  toast.warning("Please review your prompt.")
                }
              >
                Warning Toast
              </Button>

              <Button
                variant="outline"
                onClick={() =>
                  toast.info("Your prompt is ready.")
                }
              >
                Info Toast
              </Button>

              <Button
                variant="ghost"
                onClick={() =>
                  toast("Copied to clipboard.", {
                    icon: <Copy size={16} />,
                  })
                }
              >
                Default Toast
              </Button>
            </CardContent>
          </Card>
        </section>

        <footer className="border-t border-border pt-5 text-center text-xs text-muted">
          Smarter Prompt System · Design System Preview
        </footer>

      </div>
    </main>
  );
}
