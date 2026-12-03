"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clipboard,
  ClipboardCheck,
  FileText,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Target,
  WandSparkles,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

import AppShell from "@/components/layout/AppShell";
import RouteGuard from "@/components/auth/RouteGuard";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";

import promptOptimizerApi from "@/lib/api/promptOptimizerApi";

const INITIAL_FORM = {
  originalPrompt: "",
  optimizationGoal: "overall",
  additionalInstructions: "",
};

const GOALS = [
  {
    value: "overall",
    label: "Overall Improvement",
    description: "Improve clarity, structure, specificity, and completeness.",
  },
  {
    value: "clarity",
    label: "Clarity",
    description: "Make instructions easier to understand and unambiguous.",
  },
  {
    value: "specificity",
    label: "Specificity",
    description: "Make requirements more detailed and actionable.",
  },
  {
    value: "structure",
    label: "Structure",
    description: "Organize instructions into logical sections.",
  },
  {
    value: "accuracy",
    label: "Accuracy",
    description: "Improve precision and preserve factual correctness.",
  },
];

function CharacterCount({ value, limit }) {
  return (
    <span className="text-xs tabular-nums text-muted">
      {value.length.toLocaleString()} / {limit.toLocaleString()}
    </span>
  );
}

function TextareaField({
  id,
  label,
  value,
  onChange,
  limit,
  rows = 5,
  placeholder,
  description,
  required = false,
  error,
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor={id}
          className="text-sm font-medium text-secondary"
        >
          {label}
          {required && <span className="ml-1 text-error">*</span>}
        </label>

        <CharacterCount value={value} limit={limit} />
      </div>

      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        maxLength={limit}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error ? `${id}-error` : description ? `${id}-description` : undefined
        }
        className={`w-full resize-y rounded-xl border bg-elevated px-3.5 py-3 text-sm text-foreground placeholder:text-muted transition-colors duration-200 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 ${
          error ? "border-error" : "border-border"
        }`}
      />

      {error ? (
        <p id={`${id}-error`} className="text-xs text-error">
          {error}
        </p>
      ) : description ? (
        <p id={`${id}-description`} className="text-xs leading-relaxed text-muted">
          {description}
        </p>
      ) : null}
    </div>
  );
}

function PromptOptimizerContent() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [optimizedPrompt, setOptimizedPrompt] = useState("");
  const [metadata, setMetadata] = useState(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [promptError, setPromptError] = useState("");
  const [copied, setCopied] = useState(false);

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    if (field === "originalPrompt") {
      setPromptError("");
    }
  };

  const handleOptimize = async (event) => {
    event?.preventDefault();

    const originalPrompt = form.originalPrompt.trim();

    if (originalPrompt.length < 10) {
      setPromptError(
        "Original prompt must contain at least 10 characters."
      );
      toast.error("Please enter a prompt containing at least 10 characters.");
      return;
    }

    if (originalPrompt.length > 50000) {
      setPromptError("Original prompt cannot exceed 50,000 characters.");
      return;
    }

    if (form.additionalInstructions.trim().length > 3000) {
      toast.error("Additional instructions cannot exceed 3,000 characters.");
      return;
    }

    setPromptError("");
    setIsOptimizing(true);
    setOptimizedPrompt("");
    setMetadata(null);
    setCopied(false);

    try {
      const response = await promptOptimizerApi.optimizePrompt({
        originalPrompt,
        optimizationGoal: form.optimizationGoal,
        additionalInstructions: form.additionalInstructions.trim(),
      });

      const result = response.data;

      if (!result?.optimizedPrompt) {
        throw new Error("The server did not return an optimized prompt.");
      }

      setOptimizedPrompt(result.optimizedPrompt);
      setMetadata({
        model: result.model,
        usage: result.usage,
        optimizationGoal: result.optimizationGoal,
      });

      toast.success("Your prompt has been optimized successfully.");
    } catch (error) {
      if (error.name !== "AbortError") {
        toast.error(error.message || "Unable to optimize your prompt.");
      }
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleCopy = async () => {
    if (!optimizedPrompt) return;

    try {
      await navigator.clipboard.writeText(optimizedPrompt);
      setCopied(true);
      toast.success("Optimized result copied to clipboard.");

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      toast.error("Unable to copy. Please copy the result manually.");
    }
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setOptimizedPrompt("");
    setMetadata(null);
    setPromptError("");
    setCopied(false);
    toast.success("Prompt Optimizer has been reset.");
  };

  const improvementsMatch = optimizedPrompt.match(
    /##\s*Improvements Made\s*([\s\S]*)$/i
  );

  const optimizedPromptMatch = optimizedPrompt.match(
    /##\s*Optimized Prompt\s*([\s\S]*?)(?=##\s*Improvements Made|$)/i
  );

  const promptContent = optimizedPromptMatch
    ? optimizedPromptMatch[1].trim()
    : optimizedPrompt;

  const improvementsContent = improvementsMatch
    ? improvementsMatch[1].trim()
    : "";

  const totalTokens =
    metadata?.usage?.totalTokenCount ??
    metadata?.usage?.totalTokens ??
    null;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7 pb-10">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
              <WandSparkles size={20} />
            </div>

            <Badge variant="primary">AI Workspace</Badge>
          </div>

          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Prompt Optimizer
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-muted">
            Transform existing prompts into clearer, more specific,
            structured, and effective instructions with AI.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={handleReset}
          disabled={isOptimizing}
          className="shrink-0"
        >
          <RotateCcw size={15} />
          Reset
        </Button>
      </div>

      {/* Information banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4">
        <Lightbulb size={19} className="mt-0.5 shrink-0 text-primary" />

        <div>
          <p className="text-sm font-medium text-foreground">
            Improve your existing prompts
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Submit a prompt, choose what you want to improve, and let AI
            refine it while preserving your original objective.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        {/* Input form */}
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-border">
            <div className="flex items-center gap-2">
              <FileText size={18} className="text-primary" />
              <CardTitle>Your Original Prompt</CardTitle>
            </div>

            <CardDescription>
              Enter the prompt you want to improve. Choose an optimization
              goal to guide the AI.
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-5">
            <form onSubmit={handleOptimize} className="space-y-5">
              <TextareaField
                id="originalPrompt"
                label="Original Prompt"
                value={form.originalPrompt}
                onChange={(value) => updateField("originalPrompt", value)}
                limit={50000}
                rows={9}
                required
                error={promptError}
                placeholder="Example: Make me a website for selling products. It should have login, products and an admin panel..."
                description="Paste your existing AI prompt here. It must contain at least 10 characters."
              />

              {/* Optimization goals */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Target size={17} className="text-primary" />
                  <label className="text-sm font-medium text-secondary">
                    Optimization Goal
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {GOALS.map((goal) => {
                    const selected =
                      form.optimizationGoal === goal.value;

                    return (
                      <button
                        key={goal.value}
                        type="button"
                        onClick={() =>
                          updateField("optimizationGoal", goal.value)
                        }
                        aria-pressed={selected}
                        className={`rounded-xl border p-3 text-left transition-colors duration-200 ${
                          selected
                            ? "border-primary/50 bg-primary/10"
                            : "border-border bg-elevated hover:border-primary/30 hover:bg-hover"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-sm font-medium ${
                              selected ? "text-primary" : "text-foreground"
                            }`}
                          >
                            {goal.label}
                          </span>

                          {selected && (
                            <Check size={16} className="shrink-0 text-primary" />
                          )}
                        </div>

                        <p className="mt-1 text-xs leading-relaxed text-muted">
                          {goal.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <TextareaField
                id="additionalInstructions"
                label="Additional Instructions"
                value={form.additionalInstructions}
                onChange={(value) =>
                  updateField("additionalInstructions", value)
                }
                limit={3000}
                rows={3}
                placeholder="Example: Keep the prompt beginner-friendly, use React and Node.js, and include a step-by-step development plan..."
                description="Optional: Tell AI how you want the original prompt to be improved."
              />

              <div className="border-t border-border pt-5">
                <Button
                  type="submit"
                  size="lg"
                  loading={isOptimizing}
                  disabled={isOptimizing}
                  className="w-full"
                >
                  {!isOptimizing && <Sparkles size={17} />}
                  {isOptimizing
                    ? "Optimizing Your Prompt..."
                    : "Optimize Prompt"}
                  {!isOptimizing && <ArrowRight size={17} />}
                </Button>

                <p className="mt-3 text-center text-xs text-muted">
                  <Zap size={12} className="mr-1 inline-block text-primary" />
                  Powered by AI prompt engineering
                </p>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Result panel */}
        <div className="space-y-5 xl:sticky xl:top-6">
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-border">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Sparkles size={18} />
                  </div>

                  <div>
                    <CardTitle>Optimized Result</CardTitle>
                    <CardDescription>
                      Your improved prompt and recommendations
                    </CardDescription>
                  </div>
                </div>

                {optimizedPrompt && (
                  <Badge variant="success">Optimized</Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="pt-5">
              {isOptimizing ? (
                <div className="flex min-h-[360px] flex-col items-center justify-center gap-5 text-center">
                  <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
                    <WandSparkles size={27} />
                    <span className="absolute inset-0 animate-ping rounded-2xl border border-primary/20" />
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-display font-semibold text-foreground">
                      Improving your prompt
                    </h3>
                    <p className="max-w-xs text-sm leading-relaxed text-muted">
                      AI is refining your instructions while preserving
                      your original objective. This may take a few moments.
                    </p>
                  </div>
                </div>
              ) : optimizedPrompt ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted">
                      OPTIMIZED PROMPT
                    </span>
                    <span className="text-xs text-muted">
                      {promptContent.length.toLocaleString()} characters
                    </span>
                  </div>

                  <div className="max-h-[430px] min-h-[220px] overflow-y-auto rounded-xl border border-border bg-elevated p-4">
                    <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-7 text-foreground sm:text-sm">
                      {promptContent}
                    </pre>
                  </div>

                  {improvementsContent && (
                    <div className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
                      <div className="flex items-center gap-2">
                        <Sparkles size={16} className="text-primary" />
                        <h3 className="text-sm font-semibold text-foreground">
                          Improvements Made
                        </h3>
                      </div>

                      <div className="whitespace-pre-wrap text-xs leading-relaxed text-secondary">
                        {improvementsContent}
                      </div>
                    </div>
                  )}

                  <Button
                    onClick={handleCopy}
                    size="lg"
                    className="w-full"
                  >
                    {copied ? (
                      <ClipboardCheck size={17} />
                    ) : (
                      <Clipboard size={17} />
                    )}
                    {copied ? "Copied to Clipboard" : "Copy Complete Result"}
                  </Button>

                  <Button
                    onClick={() => handleOptimize()}
                    variant="outline"
                    disabled={isOptimizing}
                    className="w-full"
                  >
                    <RotateCcw size={15} />
                    Optimize Again
                  </Button>

                  {metadata && (
                    <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-2">
                      <div className="rounded-xl bg-elevated p-3">
                        <p className="text-xs text-muted">AI Model</p>
                        <p className="mt-1 break-all text-sm font-medium text-foreground">
                          {metadata.model || "Not available"}
                        </p>
                      </div>

                      <div className="rounded-xl bg-elevated p-3">
                        <p className="text-xs text-muted">Total Token Usage</p>
                        <p className="mt-1 text-sm font-medium tabular-nums text-foreground">
                          {totalTokens !== null
                            ? totalTokens.toLocaleString()
                            : "Not available"}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex min-h-[360px] flex-col items-center justify-center gap-5 px-4 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-elevated text-muted">
                    <WandSparkles size={27} />
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-display font-semibold text-foreground">
                      Your improved prompt will appear here
                    </h3>

                    <p className="max-w-xs text-sm leading-relaxed text-muted">
                      Enter your original prompt, select an optimization
                      goal, and click Optimize Prompt.
                    </p>
                  </div>

                  <Badge variant="default">
                    Waiting for your prompt
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Optimization guidance */}
          <Card>
            <CardContent className="flex items-start gap-3 pt-5">
              <Lightbulb size={19} className="mt-0.5 shrink-0 text-primary" />

              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-foreground">
                  Optimization tip
                </h3>
                <p className="text-xs leading-relaxed text-muted">
                  Choose an optimization goal based on your biggest
                  weakness. Use Overall Improvement when you want a
                  balanced refinement of the entire prompt.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <p className="text-xs text-muted">
          Your original prompt is processed using your authenticated SPS account.
        </p>

        <Link
          href="/"
          className="text-xs font-medium text-primary transition-colors hover:text-primary-hover"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

export default function PromptOptimizerPage() {
  return (
    <RouteGuard allowedRoles={["user"]}>
      <AppShell>
        <PromptOptimizerContent />
      </AppShell>
    </RouteGuard>
  );
}